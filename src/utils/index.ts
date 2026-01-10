/**
 * 安全地将对象转换为 JSON 字符串
 * 用于错误报告，处理循环引用、函数和未定义值
 * @param obj 要转换的对象
 * @param space JSON 格式化空格数
 * @returns JSON 字符串
 */
export const safeStringify = (obj: any, space?: number): string => {
  const seen = new WeakSet();

  return JSON.stringify(
    obj,
    (key, value) => {
      if (typeof value === 'object' && value !== null) {
        if (seen.has(value)) {
          return '[Circular Reference]';
        }
        seen.add(value);
      }

      // 处理函数
      if (typeof value === 'function') {
        return '[Function]';
      }

      // 处理未定义值
      if (value === undefined) {
        return '[Undefined]';
      }

      return value;
    },
    space
  );
};

/**
 * 从错误对象中提取有意义的信息
 * @param error 错误对象（可以是 Error、字符串或其他类型）
 * @returns 包含错误名称、消息和堆栈信息的对象
 */
export const extractErrorInfo = (error: any) => {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
    };
  }

  if (typeof error === 'string') {
    return {
      name: 'StringError',
      message: error,
      stack: undefined,
    };
  }

  return {
    name: 'UnknownError',
    message: safeStringify(error),
    stack: undefined,
  };
};

/**
 * 获取用户友好的浏览器信息
 * @returns 包含浏览器类型、版本、用户代理、平台和语言的对象
 */
export const getBrowserInfo = () => {
  const ua = navigator.userAgent;

  // 检测浏览器
  let browser = 'Unknown';
  let version = 'Unknown';

  if (ua.includes('Chrome')) {
    browser = 'Chrome';
    const match = ua.match(/Chrome\/(\d+)/);
    version = match ? match[1] : 'Unknown';
  } else if (ua.includes('Firefox')) {
    browser = 'Firefox';
    const match = ua.match(/Firefox\/(\d+)/);
    version = match ? match[1] : 'Unknown';
  } else if (ua.includes('Safari') && !ua.includes('Chrome')) {
    browser = 'Safari';
    const match = ua.match(/Version\/(\d+)/);
    version = match ? match[1] : 'Unknown';
  } else if (ua.includes('Edge')) {
    browser = 'Edge';
    const match = ua.match(/Edge\/(\d+)/);
    version = match ? match[1] : 'Unknown';
  }

  return {
    browser,
    version,
    userAgent: ua,
    platform: navigator.platform,
    language: navigator.language,
  };
};

/**
 * 获取性能信息（如果可用）
 * @returns 包含 DOM 加载时间、页面加载时间等性能指标的对象，如果不可用则返回 null
 */
export const getPerformanceInfo = () => {
  if (!window.performance) {
    return null;
  }

  const navigation = window.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;

  if (!navigation) {
    return null;
  }

  return {
    domContentLoaded: Math.round(navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart),
    loadComplete: Math.round(navigation.loadEventEnd - navigation.loadEventStart),
    domInteractive: Math.round(navigation.domInteractive - navigation.domContentLoadedEventStart),
    firstPaint: getFirstPaint(),
  };
};

/**
 * 获取首次绘制时间（如果可用）
 * @returns 首次绘制时间（毫秒），如果不可用则返回 null
 */
const getFirstPaint = () => {
  if (!window.performance || !window.performance.getEntriesByType) {
    return null;
  }

  const paintEntries = window.performance.getEntriesByType('paint');
  const firstPaint = paintEntries.find(entry => entry.name === 'first-paint');

  return firstPaint ? Math.round(firstPaint.startTime) : null;
};

/**
 * 防抖函数：限制快速触发的事件
 * @param func 要防抖的函数
 * @param wait 等待时间（毫秒）
 * @returns 防抖后的函数
 */
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout | undefined;

  return (...args: Parameters<T>) => {
    if (timeout) {
      clearTimeout(timeout);
    }
    timeout = setTimeout(() => func(...args), wait);
  };
};

/**
 * 生成唯一的会话 ID
 * @returns 唯一的会话 ID 字符串
 */
export const generateSessionId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

/**
 * 检查是否处于开发环境
 * @returns 是否为开发环境
 */
export const isDevelopment = (): boolean => {
  return process.env.NODE_ENV === 'development' ||
         window.location.hostname === 'localhost' ||
         window.location.hostname === '127.0.0.1';
};

// Export performance utilities
export {
  throttle,
  createLazyLoader,
  truncateString,
  EventListenerManager,
  getBrowserCapabilities,
  createMinimalErrorReporter,
} from './performance';
