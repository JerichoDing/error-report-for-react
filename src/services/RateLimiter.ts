interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
  duplicateErrorWindow: number;
}

interface RequestInfo {
  count: number;
  resetTime: number;
}

/**
 * 速率限制器
 * 限制请求频率和防止重复错误报告
 */
export class RateLimiter {
  private config: RateLimitConfig;
  private requests: Map<string, RequestInfo> = new Map();
  private recentErrors: Map<string, number> = new Map();

  constructor(config: Partial<RateLimitConfig> = {}) {
    this.config = {
      maxRequests: 10, // Max 10 requests per window
      windowMs: 60000, // 1 minute window
      duplicateErrorWindow: 5000, // 5 seconds window for duplicate errors
      ...config,
    };
  }

  /**
   * 检查是否可以发起请求
   * @param key 请求键，默认 'default'
   * @returns 是否可以发起请求
   */
  canMakeRequest(key: string = 'default'): boolean {
    const now = Date.now();
    const requestInfo = this.requests.get(key);

    if (!requestInfo || now >= requestInfo.resetTime) {
      // Reset window
      if (this.config.maxRequests === 0) {
        return false;
      }
      this.requests.set(key, {
        count: 1,
        resetTime: now + this.config.windowMs,
      });
      return true;
    }

    if (requestInfo.count >= this.config.maxRequests) {
      return false;
    }

    requestInfo.count++;
    return true;
  }

  /**
   * 检查是否可以报告错误（防止重复报告）
   * @param errorFingerprint 错误指纹
   * @returns 是否可以报告
   */
  canReportError(errorFingerprint: string): boolean {
    const now = Date.now();
    const lastReported = this.recentErrors.get(errorFingerprint);

    if (!lastReported || now - lastReported > this.config.duplicateErrorWindow) {
      this.recentErrors.set(errorFingerprint, now);
      return true;
    }

    return false;
  }

  /**
   * 创建错误指纹
   * 用于识别和防止重复报告相同的错误
   * @param error 错误对象
   * @param additionalData 额外数据
   * @returns 错误指纹字符串
   */
  createErrorFingerprint(error: Error, additionalData?: Record<string, any>): string {
    // 增强的指纹：结合堆栈跟踪签名和消息
    const stackSignature = this.extractStackSignature(error.stack || '', 3);
    const messageSignature = (error.message || '').substring(0, 100);
    const errorType = error.constructor.name;
    
    // 组合签名
    const combined = `${stackSignature}|${messageSignature}|${errorType}`;
    
    // 使用简单哈希确保不同输入产生不同输出
    let hash = 0;
    for (let i = 0; i < combined.length; i++) {
      const char = combined.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    
    // Convert to base64-like string and ensure 32 chars
    return btoa(hash.toString()).substring(0, 32).padEnd(32, '0');
  }

  /**
   * 提取堆栈跟踪签名
   * 取前 N 个有意义的帧并规范化行号以避免过度分段
   * @param stackTrace 堆栈跟踪字符串
   * @param depth 提取深度，默认 3
   * @returns 堆栈签名字符串
   */
  private extractStackSignature(stackTrace: string, depth: number = 3): string {
    if (!stackTrace) return '';
    
    const lines = stackTrace.split('\n');
    
    // 过滤有意义的帧（忽略空行和浏览器内部调用）
    const meaningfulFrames = lines.filter(line => {
      const trimmed = line.trim();
      return trimmed && 
             !trimmed.includes('chrome-extension://') &&
             !trimmed.includes('webpack://') &&
             !trimmed.includes('node_modules/react-dom') &&
             (trimmed.includes('.jsx') || trimmed.includes('.js') || trimmed.includes('.tsx') || trimmed.includes('.ts'));
    });
    
    // 取前 N 个帧
    const frames = meaningfulFrames.slice(0, depth);
    
    // 规范化每个帧（移除具体的行号和列号）
    const normalizedFrames = frames.map(frame => {
      return frame.replace(/:\d+:\d+/g, ':XX:XX').replace(/:\d+/g, ':XX');
    });
    
    return normalizedFrames.join('|');
  }

  /**
   * 获取剩余请求次数
   * @param key 请求键
   * @returns 剩余请求次数
   */
  getRemainingRequests(key: string = 'default'): number {
    const requestInfo = this.requests.get(key);
    if (!requestInfo || Date.now() >= requestInfo.resetTime) {
      return this.config.maxRequests;
    }
    return Math.max(0, this.config.maxRequests - requestInfo.count);
  }

  getResetTime(key: string = 'default'): number {
    const requestInfo = this.requests.get(key);
    return requestInfo?.resetTime || Date.now();
  }

  /**
   * 定期清理旧条目
   * 移除过期的请求计数器和错误指纹
   */
  cleanup(): void {
    const now = Date.now();
    
    // 清理请求计数器
    for (const [key, info] of this.requests.entries()) {
      if (now >= info.resetTime) {
        this.requests.delete(key);
      }
    }

    // 清理错误指纹
    for (const [fingerprint, timestamp] of this.recentErrors.entries()) {
      if (now - timestamp > this.config.duplicateErrorWindow) {
        this.recentErrors.delete(fingerprint);
      }
    }
  }
}