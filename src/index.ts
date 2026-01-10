// ========== 主要导出 ==========
export { ErrorReporter } from './services/ErrorReporter';
export { BreadcrumbManager } from './services/BreadcrumbManager';
export { RetryManager } from './services/RetryManager';
export { RateLimiter } from './services/RateLimiter';
export { OfflineManager } from './services/OfflineManager';
export { SecurityValidator } from './services/SecurityValidator';
export { SDKMonitor } from './services/SDKMonitor';
export { QuotaManager } from './services/QuotaManager';
export { BatchManager } from './services/BatchManager';
export { CompressionService } from './services/CompressionService';
export { CircuitBreaker } from './services/CircuitBreaker';

// ========== React 组件和 Hooks ==========
export { ErrorBoundary } from './components/ErrorBoundary';
export { ErrorReporterProvider } from './hooks/ErrorReporterProvider';
export { useErrorReporter } from './hooks/useErrorReporter';

// ========== 类型导出 ==========
export type {
  ErrorReporterConfig,
  Breadcrumb,
  ErrorContext,
  ErrorReport,
  ReactErrorInfo,
  ErrorBoundaryState,
  BatchConfig,
  BatchStats,
  CompressionConfig,
  CompressionStats,
  CircuitBreakerConfig,
  CircuitBreakerStats,
} from './types';

// ========== 工具函数导出 ==========
export {
  safeStringify,
  extractErrorInfo,
  getBrowserInfo,
  getPerformanceInfo,
  debounce,
  generateSessionId,
  isDevelopment,
} from './utils';

// 注意：仅使用命名导出，避免混合默认导出和命名导出