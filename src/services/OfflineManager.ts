import { ErrorReport } from '../types';

interface QueuedReport {
  report: ErrorReport;
  timestamp: number;
  attempts: number;
}

/**
 * 离线管理器
 * 在网络离线时缓存错误报告，网络恢复后自动发送
 */
export class OfflineManager {
  private queue: QueuedReport[] = [];
  private isOnline: boolean = navigator.onLine;
  private maxQueueSize: number = 50;
  private maxAge: number = 24 * 60 * 60 * 1000; // 24 hours

  constructor(maxQueueSize?: number, maxAge?: number) {
    this.maxQueueSize = maxQueueSize || 50;
    this.maxAge = maxAge || 24 * 60 * 60 * 1000;
    
    this.setupNetworkListeners();
    this.loadPersistedQueue();
  }

  private setupNetworkListeners(): void {
    window.addEventListener('online', () => {
      this.isOnline = true;
      this.processQueue();
    });

    window.addEventListener('offline', () => {
      this.isOnline = false;
    });
  }

  private loadPersistedQueue(): void {
    try {
      const stored = localStorage.getItem('errorReporter_queue');
      if (stored) {
        this.queue = JSON.parse(stored);
        this.cleanupOldReports();
      }
    } catch (error) {
      console.warn('[ErrorReporter] Failed to load persisted queue:', error);
    }
  }

  private persistQueue(): void {
    try {
      localStorage.setItem('errorReporter_queue', JSON.stringify(this.queue));
    } catch (error) {
      console.warn('[ErrorReporter] Failed to persist queue:', error);
    }
  }

  private cleanupOldReports(): void {
    const now = Date.now();
    this.queue = this.queue.filter(item => now - item.timestamp < this.maxAge);
  }

  /**
   * 将错误报告加入队列
   * @param report 要加入队列的错误报告
   */
  queueReport(report: ErrorReport): void {
    this.cleanupOldReports();
    
    // 如果队列已满，移除最旧的报告
    if (this.queue.length >= this.maxQueueSize) {
      this.queue.shift();
    }

    this.queue.push({
      report,
      timestamp: Date.now(),
      attempts: 0,
    });

    this.persistQueue();
  }

  /**
   * 处理队列中的报告
   * 尝试发送所有待处理的报告
   */
  async processQueue(): Promise<void> {
    if (!this.isOnline || this.queue.length === 0) {
      return;
    }

    const toProcess = [...this.queue];
    this.queue = [];

    for (const queuedReport of toProcess) {
      try {
        await this.sendReport(queuedReport.report);
        // 成功 - 不重新加入队列
      } catch (error) {
        queuedReport.attempts++;
        
        // 如果尝试次数未超过限制，重新加入队列
        if (queuedReport.attempts < 3) {
          this.queue.push(queuedReport);
        }
      }
    }

    this.persistQueue();
  }

  private async sendReport(report: ErrorReport): Promise<void> {
    // This will be implemented by the main ErrorReporter class
    throw new Error('sendReport method should be implemented by the main ErrorReporter class');
  }

  /**
   * 设置发送报告函数
   * 由 ErrorReporter 调用
   * @param sendFn 发送报告的函数
   */
  setSendReportFunction(sendFn: (report: ErrorReport) => Promise<void>): void {
    this.sendReport = sendFn;
  }

  /**
   * 检查当前是否在线
   * @returns 是否在线
   */
  isOnlineNow(): boolean {
    return this.isOnline;
  }

  /**
   * 获取队列大小
   * @returns 队列中的报告数量
   */
  getQueueSize(): number {
    return this.queue.length;
  }

  /**
   * 清空队列
   */
  clearQueue(): void {
    this.queue = [];
    this.persistQueue();
  }

  getQueuedReports(): readonly QueuedReport[] {
    return this.queue;
  }
}