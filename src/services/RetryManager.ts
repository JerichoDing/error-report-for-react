interface RetryConfig {
  maxRetries: number;
  initialDelay: number;
  maxDelay: number;
  backoffFactor: number;
}

/**
 * 重试管理器
 * 负责在请求失败时自动重试，使用指数退避策略
 */
export class RetryManager {
  private config: RetryConfig;
  private retryCount: Map<string, number> = new Map();

  constructor(config: Partial<RetryConfig> = {}) {
    this.config = {
      maxRetries: 3,
      initialDelay: 1000,
      maxDelay: 30000,
      backoffFactor: 2,
      ...config,
    };
  }

  /**
   * 执行操作并自动重试
   * @param operation 要执行的操作函数
   * @param operationId 操作 ID，用于跟踪重试次数
   * @returns 操作结果
   */
  async executeWithRetry<T>(
    operation: () => Promise<T>,
    operationId: string = Math.random().toString(36)
  ): Promise<T> {
    const currentRetryCount = this.retryCount.get(operationId) || 0;

    try {
      const result = await operation();
      // 成功时重置重试计数
      this.retryCount.delete(operationId);
      return result;
    } catch (error) {
      if (currentRetryCount >= this.config.maxRetries || !this.shouldRetryError(error)) {
        this.retryCount.delete(operationId);
        throw error;
      }

      // 使用指数退避计算延迟
      const delay = Math.min(
        this.config.initialDelay * Math.pow(this.config.backoffFactor, currentRetryCount),
        this.config.maxDelay
      );

      // 添加抖动以防止惊群效应
      const jitteredDelay = delay + Math.random() * 1000;

      this.retryCount.set(operationId, currentRetryCount + 1);

      return new Promise((resolve, reject) => {
        setTimeout(async () => {
          try {
            const result = await this.executeWithRetry(operation, operationId);
            resolve(result);
          } catch (retryError) {
            reject(retryError);
          }
        }, jitteredDelay);
      });
    }
  }

  isRetrying(operationId: string): boolean {
    return this.retryCount.has(operationId);
  }

  getRetryCount(operationId: string): number {
    return this.retryCount.get(operationId) || 0;
  }

  clearRetryCount(operationId: string): void {
    this.retryCount.delete(operationId);
  }

  /**
   * 判断是否应该重试错误
   * @param error 错误对象
   * @returns 是否应该重试
   */
  private shouldRetryError(error: any): boolean {
    if (!error) return false;

    // 检查认证/授权错误 - 不重试这些错误
    if (error.status === 401 || error.status === 403) {
      return false;
    }

    // 检查错误消息中的 HTTP 状态码
    if (error.message && typeof error.message === 'string') {
      const httpMatch = error.message.match(/HTTP (\d+):/);
      if (httpMatch) {
        const status = parseInt(httpMatch[1], 10);
        // 不重试认证/授权错误
        if (status === 401 || status === 403) {
          return false;
        }
        // 重试服务器错误（5xx）和某些客户端错误
        return status >= 500 || status === 429 || status === 408;
      }

      // 检查特定的错误消息
      if (error.message.includes('401') || error.message.includes('403') || 
          error.message.toLowerCase().includes('unauthorized') ||
          error.message.toLowerCase().includes('forbidden')) {
        return false;
      }
    }

    // 默认：重试网络错误、超时等
    if (error.code === 'NETWORK_ERROR' || 
        error.code === 'TIMEOUT' ||
        error.message?.includes('network') ||
        error.message?.includes('timeout')) {
      return true;
    }

    // 对于未知错误，保守处理，不重试
    return false;
  }
}