import { useContext, useCallback } from 'react';
import { ErrorReporterContext } from './ErrorReporterProvider';

/**
 * useErrorReporter Hook 的返回接口
 * 提供所有错误报告相关的功能方法
 */
export interface UseErrorReporter {
  /** 报告错误 */
  reportError: (error: Error, additionalData?: Record<string, any>) => Promise<void>;
  /** 报告自定义消息 */
  reportMessage: (
    message: string,
    level?: 'info' | 'warning' | 'error',
    additionalData?: Record<string, any>
  ) => Promise<void>;
  /** 添加面包屑记录 */
  addBreadcrumb: (
    message: string,
    category?: string,
    level?: 'info' | 'warning' | 'error' | 'debug',
    data?: Record<string, any>
  ) => void;
  /** 记录用户操作 */
  logUserAction: (action: string, data?: Record<string, any>) => void;
  /** 记录导航变化 */
  logNavigation: (from: string, to: string, data?: Record<string, any>) => void;
  /** 设置用户 ID */
  setUserId: (userId: string) => void;
  /** 设置用户邮箱 */
  setUserEmail: (email: string) => void;
  /** 设置自定义数据 */
  setCustomData: (data: Record<string, any>) => void;
  /** 清空所有面包屑 */
  clearBreadcrumbs: () => void;
  /** 检查是否启用 */
  isEnabled: () => boolean;
  /** 获取统计信息 */
  getStats: () => {
    queueSize: number;
    isOnline: boolean;
    rateLimitRemaining: number;
    rateLimitReset: number;
  };
  /** 刷新队列 */
  flushQueue: () => Promise<void>;
  /** 更新配置 */
  updateConfig: (updates: Partial<import('../types').ErrorReporterConfig>) => void;
}

/**
 * React Hook：使用错误报告器
 * 必须在 ErrorReporterProvider 内部使用
 * @returns 错误报告器的方法集合
 */
export const useErrorReporter = (): UseErrorReporter => {
  const errorReporter = useContext(ErrorReporterContext);

  if (!errorReporter) {
    throw new Error(
      'useErrorReporter must be used within an ErrorReporterProvider'
    );
  }

  const reportError = useCallback(
    async (error: Error, additionalData?: Record<string, any>) => {
      await errorReporter.reportError(error, additionalData);
    },
    [errorReporter]
  );

  const reportMessage = useCallback(
    async (
      message: string,
      level: 'info' | 'warning' | 'error' = 'error',
      additionalData?: Record<string, any>
    ) => {
      await errorReporter.reportMessage(message, level, additionalData);
    },
    [errorReporter]
  );

  const addBreadcrumb = useCallback(
    (
      message: string,
      category?: string,
      level?: 'info' | 'warning' | 'error' | 'debug',
      data?: Record<string, any>
    ) => {
      errorReporter.addBreadcrumb(message, category, level, data);
    },
    [errorReporter]
  );

  const logUserAction = useCallback(
    (action: string, data?: Record<string, any>) => {
      errorReporter.logUserAction(action, data);
    },
    [errorReporter]
  );

  const logNavigation = useCallback(
    (from: string, to: string, data?: Record<string, any>) => {
      errorReporter.logNavigation(from, to, data);
    },
    [errorReporter]
  );

  const setUserId = useCallback(
    (userId: string) => {
      errorReporter.setUserId(userId);
    },
    [errorReporter]
  );

  const setUserEmail = useCallback(
    (email: string) => {
      errorReporter.setUserEmail(email);
    },
    [errorReporter]
  );

  const setCustomData = useCallback(
    (data: Record<string, any>) => {
      errorReporter.setCustomData(data);
    },
    [errorReporter]
  );

  const clearBreadcrumbs = useCallback(() => {
    errorReporter.clearBreadcrumbs();
  }, [errorReporter]);

  const isEnabled = useCallback(() => {
    return errorReporter.isEnabled();
  }, [errorReporter]);

  const getStats = useCallback(() => {
    return errorReporter.getStats();
  }, [errorReporter]);

  const flushQueue = useCallback(async () => {
    await errorReporter.flushQueue();
  }, [errorReporter]);

  const updateConfig = useCallback((updates: Partial<import('../types').ErrorReporterConfig>) => {
    errorReporter.updateConfig(updates);
  }, [errorReporter]);

  return {
    reportError,
    reportMessage,
    addBreadcrumb,
    logUserAction,
    logNavigation,
    setUserId,
    setUserEmail,
    setCustomData,
    clearBreadcrumbs,
    isEnabled,
    getStats,
    flushQueue,
    updateConfig,
  };
};