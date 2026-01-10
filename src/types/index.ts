/**
 * 错误报告器配置接口
 */
export interface ErrorReporterConfig {
  /** 项目令牌 */
  projectToken: string;
  /** API URL */
  apiUrl: string;
  /** 环境名称（如：production、development） */
  environment?: string;
  /** 是否启用错误报告 */
  enabled?: boolean;
  /** 用户 ID */
  userId?: string;
  /** 用户邮箱 */
  userEmail?: string;
  /** 自定义数据 */
  customData?: Record<string, any>;
  /** 是否启用调试模式 */
  debug?: boolean;
  /** 最大面包屑数量 */
  maxBreadcrumbs?: number;
  /** Git 提交哈希 */
  commitHash?: string;
  /** SDK 版本 */
  version?: string;
  /** 项目名称 */
  projectName?: string;
  // 速率限制配置
  /** 每分钟最大请求数 */
  maxRequestsPerMinute?: number;
  /** 重复错误窗口（毫秒） */
  duplicateErrorWindow?: number;
  // 重试配置
  /** 最大重试次数 */
  maxRetries?: number;
  /** 初始重试延迟（毫秒） */
  initialRetryDelay?: number;
  /** 最大重试延迟（毫秒） */
  maxRetryDelay?: number;
  // 离线支持配置
  /** 是否启用离线支持 */
  enableOfflineSupport?: boolean;
  /** 最大离线队列大小 */
  maxOfflineQueueSize?: number;
  /** 离线队列最大存活时间（毫秒） */
  offlineQueueMaxAge?: number;
  // 安全和网络配置
  /** 请求超时时间（毫秒） */
  requestTimeout?: number;
  /** 允许的域名列表 */
  allowedDomains?: string[];
  /** 是否要求 HTTPS */
  requireHttps?: boolean;
  // 批处理管理配置
  /** 是否启用批处理 */
  enableBatching?: boolean;
  /** 批处理大小 */
  batchSize?: number;
  /** 批处理超时时间（毫秒） */
  batchTimeout?: number;
  /** 最大负载大小（字节） */
  maxPayloadSize?: number;
  // 压缩配置
  /** 是否启用压缩 */
  enableCompression?: boolean;
  /** 压缩阈值（字节） */
  compressionThreshold?: number;
  /** 压缩级别 */
  compressionLevel?: number;
  // 熔断器配置
  /** 是否启用熔断器 */
  enableCircuitBreaker?: boolean;
  /** 熔断器失败阈值 */
  circuitBreakerFailureThreshold?: number;
  /** 熔断器超时时间（毫秒） */
  circuitBreakerTimeout?: number;
  /** 熔断器重置超时时间（毫秒） */
  circuitBreakerResetTimeout?: number;
}

/**
 * 面包屑接口
 * 记录错误发生前的用户操作轨迹
 */
export interface Breadcrumb {
  /** 时间戳 */
  timestamp: number;
  /** 消息内容 */
  message: string;
  /** 类别 */
  category: string;
  /** 日志级别 */
  level: 'info' | 'warning' | 'error' | 'debug';
  /** 额外数据 */
  data?: Record<string, any>;
}

/**
 * 错误上下文接口
 * 包含错误发生时的环境信息
 */
export interface ErrorContext {
  /** 页面 URL */
  url: string;
  /** 用户代理 */
  userAgent: string;
  /** 时间戳 */
  timestamp: number;
  /** 用户 ID */
  userId?: string;
  /** 用户邮箱 */
  userEmail?: string;
  /** 自定义数据 */
  customData?: Record<string, any>;
  /** 面包屑数组 */
  breadcrumbs: Breadcrumb[];
}

/**
 * 错误报告接口
 * 包含完整的错误信息
 */
export interface ErrorReport {
  /** 错误消息 */
  message: string;
  /** 堆栈跟踪 */
  stack?: string;
  /** 错误类型 */
  type: string;
  /** 文件名 */
  file?: string;
  /** 行号 */
  line?: number;
  /** 列号 */
  column?: number;
  /** 环境名称 */
  environment: string;
  /** 错误上下文 */
  context: ErrorContext;
  /** 项目令牌 */
  projectToken: string;
}

export interface ReactErrorInfo {
  componentStack: string;
}

export interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
  errorInfo?: ReactErrorInfo;
}

// ========== 批处理管理器接口 ==========

/**
 * 批处理配置接口
 */
export interface BatchConfig {
  /** 批处理大小 */
  batchSize: number;
  /** 批处理超时时间（毫秒） */
  batchTimeout: number;
  /** 最大负载大小（字节） */
  maxPayloadSize: number;
}

/**
 * 批处理统计接口
 */
export interface BatchStats {
  /** 当前批处理大小 */
  currentSize: number;
  /** 总批处理数量 */
  totalBatches: number;
  /** 总错误数量 */
  totalErrors: number;
  /** 平均批处理大小 */
  averageBatchSize: number;
  /** 最后发送时间 */
  lastSentAt?: number;
}

// ========== 压缩服务接口 ==========

/**
 * 压缩配置接口
 */
export interface CompressionConfig {
  /** 压缩阈值（字节） */
  threshold: number;
  /** 压缩级别 */
  level: number;
}

/**
 * 压缩统计接口
 */
export interface CompressionStats {
  /** 总压缩次数 */
  totalCompressions: number;
  /** 总解压次数 */
  totalDecompressions: number;
  /** 总节省字节数 */
  totalBytesSaved: number;
  /** 平均压缩比 */
  averageCompressionRatio: number;
  /** 压缩时间（毫秒） */
  compressionTime: number;
}

// ========== 熔断器接口 ==========

/**
 * 熔断器配置接口
 */
export interface CircuitBreakerConfig {
  /** 失败阈值 */
  failureThreshold: number;
  /** 超时时间（毫秒） */
  timeout: number;
  /** 重置超时时间（毫秒） */
  resetTimeout: number;
}

/**
 * 熔断器统计接口
 */
export interface CircuitBreakerStats {
  /** 当前状态 */
  state: 'CLOSED' | 'OPEN' | 'HALF_OPEN';
  /** 失败次数 */
  failureCount: number;
  /** 成功次数 */
  successCount: number;
  /** 最后失败时间 */
  lastFailureTime?: number;
  /** 下次重试时间 */
  nextRetryTime?: number;
}