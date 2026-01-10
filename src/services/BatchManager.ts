import { BatchConfig, BatchStats, ErrorReport } from '../types';

/**
 * 批处理管理器
 * 负责将多个错误报告批量收集并一次性发送，提高效率
 */
export class BatchManager {
  private config: BatchConfig;
  private currentBatch: ErrorReport[] = [];
  private batchTimeout?: number;
  private stats: BatchStats = {
    currentSize: 0,
    totalBatches: 0,
    totalErrors: 0,
    averageBatchSize: 0
  };
  private sendFunction?: (errors: ErrorReport[]) => Promise<void>;

  /**
   * 构造函数
   * @param config 批处理配置选项
   */
  constructor(config?: Partial<BatchConfig>) {
    this.config = {
      batchSize: 10,
      batchTimeout: 5000,
      maxPayloadSize: 1048576, // 1MB
      ...config
    };
  }

  /**
   * 配置批处理管理器
   * @param config 配置选项
   */
  configure(config: Partial<BatchConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * 设置发送函数
   * @param sendFn 用于发送批处理错误的函数
   */
  setSendFunction(sendFn: (errors: ErrorReport[]) => Promise<void>): void {
    this.sendFunction = sendFn;
  }

  /**
   * 将错误添加到批处理队列
   * @param error 要添加的错误报告
   */
  addToBatch(error: ErrorReport): void {
    this.currentBatch.push(error);
    this.stats.currentSize = this.currentBatch.length;
    this.stats.totalErrors++;

    // 检查是否应该发送批处理
    if (this.shouldSendBatch()) {
      this.sendBatch();
    } else if (!this.batchTimeout) {
      // 为部分批处理启动超时
      this.startBatchTimeout();
    }
  }

  /**
   * 刷新批处理队列
   * 立即发送所有待处理的错误
   */
  async flush(): Promise<void> {
    if (this.currentBatch.length > 0) {
      await this.sendBatch();
    }
  }

  /**
   * 获取批处理统计信息
   * @returns 批处理统计对象
   */
  getStats(): BatchStats {
    return { ...this.stats };
  }

  /**
   * 判断是否应该发送批处理
   * @returns 是否应该发送
   */
  private shouldSendBatch(): boolean {
    if (this.currentBatch.length >= this.config.batchSize) {
      return true;
    }

    // 检查负载大小
    const payloadSize = this.calculatePayloadSize();
    return payloadSize >= this.config.maxPayloadSize;
  }

  /**
   * 计算当前批处理的负载大小
   * @returns 负载大小（字节）
   */
  private calculatePayloadSize(): number {
    try {
      return new TextEncoder().encode(JSON.stringify(this.currentBatch)).length;
    } catch {
      // 回退估算方法
      return JSON.stringify(this.currentBatch).length * 2;
    }
  }

  /**
   * 启动批处理超时定时器
   */
  private startBatchTimeout(): void {
    this.batchTimeout = window.setTimeout(() => {
      if (this.currentBatch.length > 0) {
        this.sendBatch();
      }
    }, this.config.batchTimeout);
  }

  /**
   * 清除批处理超时定时器
   */
  private clearBatchTimeout(): void {
    if (this.batchTimeout) {
      clearTimeout(this.batchTimeout);
      this.batchTimeout = undefined;
    }
  }

  /**
   * 发送批处理错误
   * 将当前批处理队列中的所有错误发送出去
   */
  private async sendBatch(): Promise<void> {
    if (this.currentBatch.length === 0) {
      return;
    }

    const batch = [...this.currentBatch];
    this.currentBatch = [];
    this.stats.currentSize = 0;
    this.clearBatchTimeout();

    try {
      if (this.sendFunction) {
        await this.sendFunction(batch);
        
        // 成功发送后更新统计信息
        this.stats.totalBatches++;
        this.stats.lastSentAt = Date.now();
        this.updateAverageBatchSize(batch.length);
      }
    } catch (error) {
      // 失败时，可以实现重试逻辑或加入队列
      console.error('Failed to send batch:', error);
      throw error;
    }
  }

  /**
   * 更新平均批处理大小
   * @param batchSize 当前批处理大小
   */
  private updateAverageBatchSize(batchSize: number): void {
    const totalErrors = this.stats.totalErrors;
    const totalBatches = this.stats.totalBatches;
    
    if (totalBatches > 0) {
      this.stats.averageBatchSize = totalErrors / totalBatches;
    }
  }

  /**
   * 更新配置
   * @param newConfig 新的配置选项
   */
  updateConfig(newConfig: Partial<BatchConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * 重置批处理管理器
   * 清空所有批处理和统计信息
   */
  reset(): void {
    this.currentBatch = [];
    this.stats = {
      currentSize: 0,
      totalBatches: 0,
      totalErrors: 0,
      averageBatchSize: 0
    };
    this.clearBatchTimeout();
  }
}