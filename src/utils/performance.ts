// ========== 性能优化工具函数 ==========

/**
 * 防抖函数：限制函数调用频率
 * @param func 要防抖的函数
 * @param wait 等待时间（毫秒）
 * @returns 防抖后的函数
 */
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout | null = null;
  
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

/**
 * 节流函数：限制函数调用频率
 * @param func 要节流的函数
 * @param wait 等待时间（毫秒）
 * @returns 节流后的函数
 */
export const throttle = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let inThrottle = false;
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, wait);
    }
  };
};

/**
 * 创建懒加载器：用于延迟加载重型操作
 * @param loader 加载函数
 * @returns 懒加载函数
 */
export const createLazyLoader = <T>(loader: () => Promise<T>) => {
  let cached: T | null = null;
  let loading: Promise<T> | null = null;
  
  return async (): Promise<T> => {
    if (cached) return cached;
    if (loading) return loading;
    
    loading = loader();
    cached = await loading;
    loading = null;
    
    return cached;
  };
};

/**
 * 内存高效的字符串截断
 * @param str 要截断的字符串
 * @param maxLength 最大长度
 * @returns 截断后的字符串
 */
export const truncateString = (str: string, maxLength: number): string => {
  if (str.length <= maxLength) return str;
  return str.substring(0, maxLength - 3) + '...';
};

/**
 * 安全的 JSON 序列化：处理循环引用
 * @param obj 要序列化的对象
 * @param maxDepth 最大深度，默认 10
 * @returns JSON 字符串
 */
export const safeStringify = (obj: any, maxDepth: number = 10): string => {
  const seen = new WeakSet();
  
  const replacer = (key: string, value: any): any => {
    if (typeof value === 'object' && value !== null) {
      if (seen.has(value)) {
        return '[Circular]';
      }
      seen.add(value);
    }
    
    // 截断长字符串
    if (typeof value === 'string' && value.length > 1000) {
      return truncateString(value, 1000);
    }
    
    // 处理函数
    if (typeof value === 'function') {
      return '[Function]';
    }
    
    return value;
  };
  
  try {
    return JSON.stringify(obj, replacer);
  } catch (error) {
    return '[Serialization Error]';
  }
};

/**
 * 事件监听器管理器
 * 用于高效地管理和清理事件监听器
 */
export class EventListenerManager {
  private listeners: Array<{
    element: EventTarget;
    event: string;
    handler: EventListener;
    options?: AddEventListenerOptions;
  }> = [];
  
  /**
   * 添加事件监听器
   * @param element 目标元素
   * @param event 事件名称
   * @param handler 事件处理器
   * @param options 事件选项
   */
  add(
    element: EventTarget,
    event: string,
    handler: EventListener,
    options?: AddEventListenerOptions
  ): void {
    element.addEventListener(event, handler, options);
    this.listeners.push({ element, event, handler, options });
  }
  
  /**
   * 清理所有事件监听器
   */
  cleanup(): void {
    this.listeners.forEach(({ element, event, handler, options }) => {
      element.removeEventListener(event, handler, options);
    });
    this.listeners = [];
  }
}

/**
 * 检测浏览器能力
 * @returns 包含各种浏览器能力检测结果的对象
 */
export const getBrowserCapabilities = (): {
  supportsLocalStorage: boolean;
  supportsSessionStorage: boolean;
  supportsFetch: boolean;
  supportsWebWorkers: boolean;
  supportsNavigationAPI: boolean;
} => {
  const capabilities = {
    supportsLocalStorage: false,
    supportsSessionStorage: false,
    supportsFetch: false,
    supportsWebWorkers: false,
    supportsNavigationAPI: false,
  };
  
  try {
    capabilities.supportsLocalStorage = 'localStorage' in window && window.localStorage !== null;
  } catch (e) {
    capabilities.supportsLocalStorage = false;
  }
  
  try {
    capabilities.supportsSessionStorage = 'sessionStorage' in window && window.sessionStorage !== null;
  } catch (e) {
    capabilities.supportsSessionStorage = false;
  }
  
  capabilities.supportsFetch = typeof fetch !== 'undefined';
  capabilities.supportsWebWorkers = typeof Worker !== 'undefined';
  capabilities.supportsNavigationAPI = 'navigation' in window;
  
  return capabilities;
};

/**
 * 创建最小化错误报告器
 * 用于减小打包体积的树摇优化版本
 * 仅包含基本功能
 * @returns 最小化的错误报告器对象
 */
export const createMinimalErrorReporter = () => {
  // 这是一个可树摇的最小版本
  // 仅包含基本功能以减小打包体积
  return {
    reportError: (error: Error) => {
      // Minimal implementation
      console.error('Error:', error);
    },
    isEnabled: () => true,
  };
};