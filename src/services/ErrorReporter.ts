import { ErrorReporterConfig, ErrorReport, ErrorContext } from '../types';
import { BreadcrumbManager } from './BreadcrumbManager';
import { RetryManager } from './RetryManager';
import { RateLimiter } from './RateLimiter';
import { OfflineManager } from './OfflineManager';
import { SecurityValidator } from './SecurityValidator';
import { SDKMonitor } from './SDKMonitor';
import { QuotaManager } from './QuotaManager';
import { BatchManager } from './BatchManager';
import { CompressionService } from './CompressionService';
import { CircuitBreaker } from './CircuitBreaker';

/**
 * 错误报告器核心类
 * 负责收集、处理和发送错误报告到 Error Explorer 服务
 */
export class ErrorReporter {
  private config: ErrorReporterConfig;
  private breadcrumbManager: BreadcrumbManager;
  private retryManager: RetryManager;
  private rateLimiter: RateLimiter;
  private offlineManager: OfflineManager;
  private securityValidator: SecurityValidator;
  private sdkMonitor: SDKMonitor;
  private quotaManager: QuotaManager;
  private batchManager: BatchManager;
  private compressionService: CompressionService;
  private circuitBreaker: CircuitBreaker;
  private isInitialized: boolean = false;
  private cleanupInterval: number | null = null;

  /**
   * 构造函数
   * @param config 错误报告器配置选项
   */
  constructor(config: ErrorReporterConfig) {
    this.config = {
      environment: 'production',
      enabled: true,
      debug: false,
      maxBreadcrumbs: 50,
      commitHash: undefined,
      version: '1.0.0',
      projectName: 'react-app',
      maxRequestsPerMinute: 10,
      duplicateErrorWindow: 5000,
      maxRetries: 3,
      initialRetryDelay: 1000,
      maxRetryDelay: 30000,
      enableOfflineSupport: true,
      maxOfflineQueueSize: 50,
      offlineQueueMaxAge: 24 * 60 * 60 * 1000,
      // 批处理管理默认配置
      enableBatching: true,
      batchSize: 10,
      batchTimeout: 5000,
      maxPayloadSize: 1048576, // 1MB
      // 压缩默认配置
      enableCompression: true,
      compressionThreshold: 1024, // 1KB
      compressionLevel: 6,
      // 熔断器默认配置
      enableCircuitBreaker: true,
      circuitBreakerFailureThreshold: 5,
      circuitBreakerTimeout: 30000,
      circuitBreakerResetTimeout: 60000,
      ...config,
    };

    this.breadcrumbManager = new BreadcrumbManager(this.config.maxBreadcrumbs!);
    this.retryManager = new RetryManager({
      maxRetries: this.config.maxRetries,
      initialDelay: this.config.initialRetryDelay,
      maxDelay: this.config.maxRetryDelay,
    });
    this.rateLimiter = new RateLimiter({
      maxRequests: this.config.maxRequestsPerMinute,
      windowMs: 60000,
      duplicateErrorWindow: this.config.duplicateErrorWindow,
    });
    this.offlineManager = new OfflineManager(
      this.config.maxOfflineQueueSize,
      this.config.offlineQueueMaxAge
    );
    this.securityValidator = new SecurityValidator({
      requireHttps: this.config.environment === 'production',
      validateToken: true,
      maxPayloadSize: 1024 * 1024, // 1MB
    });
    this.sdkMonitor = new SDKMonitor();
    this.quotaManager = new QuotaManager({
      dailyLimit: 1000,
      monthlyLimit: 10000,
      payloadSizeLimit: 1024 * 1024,
      burstLimit: 50,
      burstWindowMs: 60000,
    });

    // Initialize new services
    this.batchManager = new BatchManager({
      batchSize: this.config.batchSize || 10,
      batchTimeout: this.config.batchTimeout || 5000,
      maxPayloadSize: this.config.maxPayloadSize || 1048576
    });

    this.compressionService = new CompressionService({
      threshold: this.config.compressionThreshold || 1024,
      level: this.config.compressionLevel || 6
    });

    this.circuitBreaker = new CircuitBreaker({
      failureThreshold: this.config.circuitBreakerFailureThreshold || 5,
      timeout: this.config.circuitBreakerTimeout || 30000,
      resetTimeout: this.config.circuitBreakerResetTimeout || 60000
    });

    // 设置批处理管理器的发送函数
    if (this.config.enableBatching) {
      this.batchManager.setSendFunction((errors) => this.sendBatchDirectly(errors));
    }
    
    this.initialize();
  }

  /**
   * 初始化错误报告器
   * 验证配置、设置全局错误处理器和定期清理任务
   */
  private initialize(): void {
    if (!this.config.enabled) {
      return;
    }

    // 验证配置
    this.validateConfiguration();

    // 设置全局错误处理器
    this.setupGlobalHandlers();
    
    // 配置离线管理器
    if (this.config.enableOfflineSupport) {
      this.offlineManager.setSendReportFunction((report) => this.sendReportDirectly(report));
    }
    
    // 设置定期清理任务
    this.cleanupInterval = window.setInterval(() => {
      this.rateLimiter.cleanup();
    }, 60000); // 每分钟清理一次
    
    this.isInitialized = true;

    if (this.config.debug) {
      console.log('[ErrorReporter] Initialized with config:', this.config);
    }
  }

  /**
   * 设置全局错误处理器
   * 监听未处理的 Promise 拒绝、全局 JavaScript 错误，并拦截控制台和网络请求
   */
  private setupGlobalHandlers(): void {
    // 处理未捕获的 Promise 拒绝
    window.addEventListener('unhandledrejection', (event) => {
      this.reportError(new Error(event.reason), {
        type: 'unhandledrejection',
        reason: event.reason,
      });
    });

    // 处理全局 JavaScript 错误
    window.addEventListener('error', (event) => {
      this.reportError(event.error || new Error(event.message), {
        type: 'javascript',
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
      });
    });

    // 拦截控制台错误用于面包屑记录
    this.interceptConsole();

    // 拦截 fetch 请求用于面包屑记录
    this.interceptFetch();

    // 跟踪导航变化
    this.trackNavigation();
  }

  /**
   * 拦截控制台输出
   * 将 console.error 和 console.warn 的输出记录为面包屑
   */
  private interceptConsole(): void {
    const originalConsole = {
      log: console.log,
      warn: console.warn,
      error: console.error,
    };

    console.error = (...args) => {
      this.breadcrumbManager.logConsole('error', args.join(' '));
      originalConsole.error.apply(console, args);
    };

    console.warn = (...args) => {
      this.breadcrumbManager.logConsole('warn', args.join(' '));
      originalConsole.warn.apply(console, args);
    };
  }

  /**
   * 拦截 fetch 请求
   * 将 HTTP 请求记录为面包屑
   */
  private interceptFetch(): void {
    const originalFetch = window.fetch;

    window.fetch = async (...args) => {
      const [url, options] = args;
      const method = options?.method || 'GET';
      
      try {
        const response = await originalFetch(...args);
        this.breadcrumbManager.logHttpRequest(
          method,
          typeof url === 'string' ? url : url.toString(),
          response.status
        );
        return response;
      } catch (error) {
        this.breadcrumbManager.logHttpRequest(
          method,
          typeof url === 'string' ? url : url.toString(),
          0,
          { error: (error as Error).message }
        );
        throw error;
      }
    };
  }

  /**
   * 跟踪导航变化
   * 监听页面导航事件并记录为面包屑（支持 SPA）
   */
  private trackNavigation(): void {
    // 跟踪初始页面加载
    this.breadcrumbManager.logNavigation('', window.location.pathname);

    // 跟踪导航变化（用于单页应用）
    let currentPath = window.location.pathname;
    
    const handleNavigationChange = () => {
      if (window.location.pathname !== currentPath) {
        this.breadcrumbManager.logNavigation(currentPath, window.location.pathname);
        currentPath = window.location.pathname;
      }
    };

    // 监听浏览器导航事件
    window.addEventListener('popstate', handleNavigationChange);
    
    // 重写 history 方法以捕获程序化导航
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;
    
    history.pushState = function(...args) {
      const result = originalPushState.apply(this, args);
      handleNavigationChange();
      return result;
    };
    
    history.replaceState = function(...args) {
      const result = originalReplaceState.apply(this, args);
      handleNavigationChange();
      return result;
    };

    // 监听 hashchange 事件以支持基于哈希的路由
    window.addEventListener('hashchange', handleNavigationChange);
  }

  /**
   * 创建错误上下文信息
   * @returns 包含 URL、用户代理、时间戳、用户信息和面包屑的上下文对象
   */
  private createErrorContext(): ErrorContext {
    return {
      url: window.location.href,
      userAgent: navigator.userAgent,
      timestamp: Date.now(),
      userId: this.config.userId,
      userEmail: this.config.userEmail,
      customData: this.config.customData,
      breadcrumbs: this.breadcrumbManager.getBreadcrumbs(),
    };
  }

  /**
   * 报告错误到 Error Explorer
   * 这是核心方法，负责错误收集、限流检查、配额验证和发送
   * @param error 要报告的错误对象
   * @param additionalData 额外的错误数据
   */
  public async reportError(
    error: Error,
    additionalData?: Record<string, any>
  ): Promise<void> {
    if (!this.config.enabled || !this.isInitialized) {
      return;
    }

    try {
      // 检查速率限制
      const errorFingerprint = this.rateLimiter.createErrorFingerprint(error, additionalData);
      
      const canMakeRequest = this.rateLimiter.canMakeRequest();
      const canReportError = this.rateLimiter.canReportError(errorFingerprint);
      
      
      if (!canMakeRequest || !canReportError) {
        this.sdkMonitor.recordErrorDropped('rate_limit');
        if (this.config.debug) {
          console.log('[ErrorReporter] Rate limited, skipping error report');
        }
        return;
      }

      const report: ErrorReport = {
        message: error.message,
        stack: error.stack,
        type: error.constructor.name,
        environment: this.config.environment!,
        context: this.createErrorContext(),
        projectToken: this.config.projectToken,
        ...additionalData,
      };

      // 估算负载大小
      const estimatedSize = JSON.stringify(report).length;
      
      // 检查配额限制
      const quotaCheck = this.quotaManager.canSendError(estimatedSize);
      if (!quotaCheck.allowed) {
        this.sdkMonitor.recordErrorDropped('other');
        if (this.config.debug) {
          console.log('[ErrorReporter] Quota exceeded:', quotaCheck.reason);
        }
        return;
      }

      if (this.config.debug) {
        console.log('[ErrorReporter] Reporting error:', report);
      }

      // 如果启用了批处理，使用批处理管理器，否则直接发送
      if (this.config.enableBatching) {
        this.batchManager.addToBatch(report);
      } else {
        await this.sendReport(report);
      }
      this.quotaManager.recordErrorSent(estimatedSize);
      this.sdkMonitor.recordErrorReported(estimatedSize);
    } catch (reportingError) {
      this.sdkMonitor.recordErrorDropped('other');
      if (this.config.debug) {
        console.error('[ErrorReporter] Failed to report error:', reportingError);
      }
    }
  }

  /**
   * 报告自定义消息
   * @param message 要报告的消息内容
   * @param level 消息级别（info/warning/error）
   * @param additionalData 额外的数据
   */
  public async reportMessage(
    message: string,
    level: 'info' | 'warning' | 'error' = 'error',
    additionalData?: Record<string, any>
  ): Promise<void> {
    const error = new Error(message);
    error.name = 'CustomMessage';
    
    await this.reportError(error, {
      type: 'CustomMessage',
      level,
      ...additionalData,
    });
  }

  /**
   * 发送错误报告
   * 处理离线状态、重试逻辑和离线队列
   * @param report 要发送的错误报告
   */
  private async sendReport(report: ErrorReport): Promise<void> {
    
    // 检查是否离线，如果是则加入队列
    if (this.config.enableOfflineSupport && !this.offlineManager.isOnlineNow()) {
      this.offlineManager.queueReport(report);
      if (this.config.debug) {
        console.log('[ErrorReporter] Offline, queuing report');
      }
      return;
    }


    // 使用重试逻辑尝试发送
    try {
      await this.retryManager.executeWithRetry(() => this.sendReportDirectly(report));
      
      // 如果重新上线，处理离线队列
      if (this.config.enableOfflineSupport) {
        await this.offlineManager.processQueue();
      }
    } catch (error) {
      // 如果启用了离线支持，将报告加入队列
      if (this.config.enableOfflineSupport) {
        this.offlineManager.queueReport(report);
        if (this.config.debug) {
          console.log('[ErrorReporter] Failed to send, queuing for retry');
        }
      } else {
        throw error;
      }
    }
  }

  /**
   * 直接发送批处理错误报告
   * 处理压缩、安全验证、超时和熔断器逻辑
   * @param errors 要发送的错误报告数组
   */
  private async sendBatchDirectly(errors: ErrorReport[]): Promise<void> {
    if (errors.length === 0) return;

    const requestId = this.sdkMonitor.recordRequestStart();
    
    try {
      // 如果启用了熔断器，使用熔断器执行
      const sendOperation = async () => {
        // 如果启用且支持，应用压缩
        let payload: any = errors;
        
        if (this.config.enableCompression && this.compressionService.isSupported()) {
          const shouldCompress = this.compressionService.shouldCompress(errors);
          if (shouldCompress) {
            try {
              const compressedData = await this.compressionService.compress(errors);
              payload = { compressed: true, data: compressedData };
            } catch (compressionError) {
              if (this.config.debug) {
                console.warn('[ErrorReporter] Compression failed, sending uncompressed:', compressionError);
              }
              // 回退到未压缩格式
              payload = errors;
            }
          }
        }

        // 清理负载以确保安全
        const sanitizedPayload = this.securityValidator.sanitizeData(payload);
        const payloadString = JSON.stringify(sanitizedPayload);
        const payloadSize = new Blob([payloadString]).size;

        // 验证负载大小
        const sizeValidation = this.securityValidator.validatePayloadSize(payloadString);
        if (!sizeValidation.isValid) {
          this.sdkMonitor.recordRequestFailure(requestId, new Error(sizeValidation.error!));
          throw new Error(`Batch payload validation failed: ${sizeValidation.error}`);
        }

        // 创建 AbortController 用于超时控制
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.config.requestTimeout || 30000);

        try {
          const response = await fetch(`${this.config.apiUrl}/webhook/error/${this.config.projectToken}`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: payloadString,
            signal: controller.signal,
          });

          clearTimeout(timeoutId);

          if (!response.ok) {
            // 处理特定的 HTTP 错误
            if (response.status === 429) {
              throw new Error('Rate limit exceeded by server');
            }
            if (response.status === 413) {
              throw new Error('Batch payload too large');
            }
            
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
          }

          return response;
        } catch (error) {
          clearTimeout(timeoutId);
          
          if (error instanceof Error && error.name === 'AbortError') {
            throw new Error('Request timeout');
          }
          
          throw error;
        }
      };

      // 如果启用了熔断器，使用熔断器执行
      if (this.config.enableCircuitBreaker) {
        await this.circuitBreaker.execute(sendOperation);
      } else {
        await sendOperation();
      }

      this.sdkMonitor.recordRequestSuccess(requestId, new Blob([JSON.stringify(errors)]).size);
      
      if (this.config.debug) {
        console.log(`[ErrorReporter] Batch of ${errors.length} errors sent successfully`);
      }
    } catch (error) {
      this.sdkMonitor.recordRequestFailure(requestId, error as Error);
      
      if (this.config.debug) {
        console.error('[ErrorReporter] Failed to send batch:', error);
      }
      
      throw error;
    }
  }

  /**
   * 直接发送单个错误报告
   * 将报告转换为 Error Explorer webhook 格式并发送
   * @param report 要发送的错误报告
   */
  private async sendReportDirectly(report: ErrorReport): Promise<void> {
    
    const requestId = this.sdkMonitor.recordRequestStart();
    
    try {
      // 将报告转换为 Error Explorer webhook 格式
      const rawPayload = {
        message: report.message,
        exception_class: report.type || 'Error',
        file: this.extractFilename(report.stack) || 'unknown',
        line: this.extractLineNumber(report.stack) || 0,
        project: this.config.projectName,
        stack_trace: report.stack || '',
        environment: report.environment,
        commitHash: this.config.commitHash,
        timestamp: new Date().toISOString(),
        user_agent: navigator.userAgent,
        url: window.location.href,
        user_id: this.config.userId,
        user_email: this.config.userEmail,
        custom_data: {
          ...report.context.customData,
          // Extract additional fields that are not part of base ErrorReport interface
          ...Object.fromEntries(
            Object.entries(report as any).filter(([key]) => 
              !['message', 'stack', 'type', 'file', 'line', 'column', 'environment', 'context', 'projectToken'].includes(key)
            )
          ),
          breadcrumbs: report.context.breadcrumbs,
          react_sdk: true,
          sdk_version: this.config.version
        }
      };

      
      // 清理负载以确保安全
      const sanitizedPayload = this.securityValidator.sanitizeData(rawPayload);
      const payloadString = JSON.stringify(sanitizedPayload);
      const payloadSize = new Blob([payloadString]).size;


      // 验证负载大小
      const sizeValidation = this.securityValidator.validatePayloadSize(payloadString);
      if (!sizeValidation.isValid) {
        this.sdkMonitor.recordRequestFailure(requestId, new Error(sizeValidation.error!));
        throw new Error(`Payload validation failed: ${sizeValidation.error}`);
      }
      

      // 创建 AbortController 用于超时控制
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.config.requestTimeout || 30000);

      try {
        
        const response = await fetch(`${this.config.apiUrl}/webhook/error/${this.config.projectToken}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: payloadString,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          // Handle specific HTTP errors
          if (response.status === 429) {
            this.sdkMonitor.recordRequestFailure(requestId, new Error('Rate limit exceeded by server'));
            throw new Error('Rate limit exceeded by server');
          }
          if (response.status === 413) {
            this.sdkMonitor.recordRequestFailure(requestId, new Error('Payload too large'));
            throw new Error('Payload too large');
          }
          
          const error = new Error(`HTTP ${response.status}: ${response.statusText}`);
          this.sdkMonitor.recordRequestFailure(requestId, error);
          throw error;
        }

        this.sdkMonitor.recordRequestSuccess(requestId, payloadSize);
      } catch (error) {
        clearTimeout(timeoutId);
        
        if (error instanceof Error && error.name === 'AbortError') {
          const timeoutError = new Error('Request timeout');
          this.sdkMonitor.recordRequestFailure(requestId, timeoutError);
          throw timeoutError;
        }
        
        this.sdkMonitor.recordRequestFailure(requestId, error as Error);
        throw error;
      }
    } catch (globalError) {
      this.sdkMonitor.recordRequestFailure(requestId, globalError as Error);
      throw globalError;
    }
  }

  /**
   * 从堆栈跟踪中提取文件名
   * @param stack 堆栈跟踪字符串
   * @returns 文件名或 null
   */
  private extractFilename(stack?: string): string | null {
    if (!stack) return null;
    
    const match = stack.match(/at .+? \((.+?):\d+:\d+\)/);
    if (match) {
      return match[1].split('/').pop() || null;
    }
    
    const simpleMatch = stack.match(/(\w+\.tsx?:\d+:\d+)/);
    if (simpleMatch) {
      return simpleMatch[1].split(':')[0];
    }
    
    return null;
  }

  /**
   * 从堆栈跟踪中提取行号
   * @param stack 堆栈跟踪字符串
   * @returns 行号或 null
   */
  private extractLineNumber(stack?: string): number | null {
    if (!stack) return null;
    
    const match = stack.match(/:(\d+):\d+/);
    return match ? parseInt(match[1], 10) : null;
  }

  // ========== 公共 API 方法 ==========
  
  /**
   * 添加面包屑记录
   * @param message 面包屑消息
   * @param category 面包屑类别
   * @param level 日志级别
   * @param data 额外数据
   */
  public addBreadcrumb(
    message: string,
    category?: string,
    level?: 'info' | 'warning' | 'error' | 'debug',
    data?: Record<string, any>
  ): void {
    this.breadcrumbManager.addBreadcrumb(message, category, level, data);
  }

  /**
   * 记录用户操作
   * @param action 操作名称
   * @param data 额外数据
   */
  public logUserAction(action: string, data?: Record<string, any>): void {
    this.breadcrumbManager.logUserAction(action, data);
  }

  /**
   * 记录导航变化
   * @param from 来源路径
   * @param to 目标路径
   * @param data 额外数据
   */
  public logNavigation(from: string, to: string, data?: Record<string, any>): void {
    this.breadcrumbManager.logNavigation(from, to, data);
  }

  /**
   * 设置用户 ID
   * @param userId 用户 ID
   */
  public setUserId(userId: string): void {
    this.config.userId = userId;
  }

  /**
   * 设置用户邮箱
   * @param email 用户邮箱
   */
  public setUserEmail(email: string): void {
    this.config.userEmail = email;
  }

  /**
   * 设置自定义数据
   * @param data 自定义数据对象
   */
  public setCustomData(data: Record<string, any>): void {
    this.config.customData = { ...this.config.customData, ...data };
  }

  /**
   * 清空所有面包屑
   */
  public clearBreadcrumbs(): void {
    this.breadcrumbManager.clearBreadcrumbs();
  }

  /**
   * 检查错误报告器是否启用
   * @returns 是否启用
   */
  public isEnabled(): boolean {
    return this.config.enabled!;
  }

  /**
   * 销毁错误报告器
   * 清理所有定时器和资源
   */
  public destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    
    if (this.config.enableOfflineSupport) {
      this.offlineManager.clearQueue();
    }
    
    // 如果启用了调试模式，导出最终指标
    if (this.config.debug) {
      console.log('[ErrorReporter] Final SDK metrics:', this.sdkMonitor.exportMetrics());
    }
  }

  // ========== 工具方法 ==========
  
  /**
   * 获取统计信息
   * @returns 包含队列大小、在线状态、速率限制和健康状态的统计对象
   */
  public getStats(): {
    queueSize: number;
    isOnline: boolean;
    rateLimitRemaining: number;
    rateLimitReset: number;
    sdkMetrics: ReturnType<SDKMonitor['getMetrics']>;
    quotaUsage: ReturnType<QuotaManager['getUsageStats']>;
    healthStatus: ReturnType<SDKMonitor['getHealthStatus']>;
  } {
    const queueSize = this.config.enableOfflineSupport ? this.offlineManager.getQueueSize() : 0;
    this.sdkMonitor.recordQueueSize(queueSize);
    
    return {
      queueSize,
      isOnline: this.offlineManager.isOnlineNow(),
      rateLimitRemaining: this.rateLimiter.getRemainingRequests(),
      rateLimitReset: this.rateLimiter.getResetTime(),
      sdkMetrics: this.sdkMonitor.getMetrics(),
      quotaUsage: this.quotaManager.getUsageStats(),
      healthStatus: this.sdkMonitor.getHealthStatus(),
    };
  }

  /**
   * 刷新队列
   * 处理所有待发送的离线队列中的报告
   */
  public async flushQueue(): Promise<void> {
    if (this.config.enableOfflineSupport) {
      await this.offlineManager.processQueue();
    }
  }

  /**
   * 更新配置
   * @param updates 要更新的配置项
   */
  public updateConfig(updates: Partial<ErrorReporterConfig>): void {
    this.config = { ...this.config, ...updates };
    
    // 如果关键设置发生变化，重新验证配置
    if (updates.apiUrl || updates.projectToken) {
      this.validateConfiguration();
    }
    
    if (this.config.debug) {
      console.log('[ErrorReporter] Config updated:', updates);
    }
  }

  // ========== 服务管理方法 ==========
  
  /**
   * 刷新批处理队列
   * 立即发送所有待处理的批处理错误
   */
  public async flushBatch(): Promise<void> {
    if (this.config.enableBatching) {
      await this.batchManager.flush();
    }
  }

  /**
   * 获取批处理统计信息
   * @returns 批处理统计对象，如果未启用批处理则返回 null
   */
  public getBatchStats(): ReturnType<BatchManager['getStats']> | null {
    return this.config.enableBatching ? this.batchManager.getStats() : null;
  }

  /**
   * 获取压缩统计信息
   * @returns 压缩统计对象，如果未启用压缩则返回 null
   */
  public getCompressionStats(): ReturnType<CompressionService['getStats']> | null {
    return this.config.enableCompression ? this.compressionService.getStats() : null;
  }

  /**
   * 获取熔断器统计信息
   * @returns 熔断器统计对象，如果未启用熔断器则返回 null
   */
  public getCircuitBreakerStats(): ReturnType<CircuitBreaker['getStats']> | null {
    return this.config.enableCircuitBreaker ? this.circuitBreaker.getStats() : null;
  }

  /**
   * 检查是否支持压缩
   * @returns 是否支持压缩
   */
  public isCompressionSupported(): boolean {
    return (this.config.enableCompression || false) && this.compressionService.isSupported();
  }

  /**
   * 重置压缩统计信息
   */
  public resetCompressionStats(): void {
    if (this.config.enableCompression) {
      this.compressionService.resetStats();
    }
  }

  /**
   * 重置熔断器
   */
  public resetCircuitBreaker(): void {
    if (this.config.enableCircuitBreaker) {
      this.circuitBreaker.reset();
    }
  }

  /**
   * 强制打开熔断器
   */
  public forceCircuitBreakerOpen(): void {
    if (this.config.enableCircuitBreaker) {
      this.circuitBreaker.forceOpen();
    }
  }

  /**
   * 强制关闭熔断器
   */
  public forceCircuitBreakerClose(): void {
    if (this.config.enableCircuitBreaker) {
      this.circuitBreaker.forceClose();
    }
  }

  /**
   * 检查熔断器是否打开
   * @returns 熔断器是否打开
   */
  public isCircuitBreakerOpen(): boolean {
    return this.config.enableCircuitBreaker ? this.circuitBreaker.isCircuitOpen() : false;
  }

  /**
   * 验证配置
   * 检查 API URL 和项目令牌的有效性
   */
  private validateConfiguration(): void {
    // 验证 API URL
    const urlValidation = this.securityValidator.validateApiUrl(this.config.apiUrl);
    if (!urlValidation.isValid) {
      const error = `Invalid API URL: ${urlValidation.error}`;
      if (this.config.debug) {
        console.error('[ErrorReporter]', error);
      }
      throw new Error(error);
    }

    // 验证项目令牌
    const tokenValidation = this.securityValidator.validateProjectToken(this.config.projectToken);
    if (!tokenValidation.isValid) {
      const error = `Invalid project token: ${tokenValidation.error}`;
      if (this.config.debug) {
        console.error('[ErrorReporter]', error);
      }
      throw new Error(error);
    }
  }
}