import React, { createContext, ReactNode, useMemo } from 'react';
import { ErrorReporter } from '../services/ErrorReporter';
import { ErrorReporterConfig } from '../types';

/**
 * 错误报告器上下文
 * 用于在 React 组件树中共享 ErrorReporter 实例
 */
export const ErrorReporterContext = createContext<ErrorReporter | null>(null);

interface ErrorReporterProviderProps {
  children: ReactNode;
  config: ErrorReporterConfig;
}

/**
 * 错误报告器 Provider 组件
 * 提供 ErrorReporter 实例给子组件使用
 * @param children 子组件
 * @param config 错误报告器配置
 */
export const ErrorReporterProvider: React.FC<ErrorReporterProviderProps> = ({
  children,
  config,
}) => {
  const errorReporter = useMemo(() => {
    return new ErrorReporter(config);
  }, [config]);

  return (
    <ErrorReporterContext.Provider value={errorReporter}>
      {children}
    </ErrorReporterContext.Provider>
  );
};