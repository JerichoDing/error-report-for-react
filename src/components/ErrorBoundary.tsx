import React, { Component, ReactNode } from 'react';
import { ErrorBoundaryState, ReactErrorInfo } from '../types';
import { ErrorReporter } from '../services/ErrorReporter';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode | ((error: Error, errorInfo: ReactErrorInfo) => ReactNode);
  onError?: (error: Error, errorInfo: ReactErrorInfo) => void;
  errorReporter?: ErrorReporter;
}

/**
 * React 错误边界组件
 * 捕获子组件树中的 JavaScript 错误并自动报告
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      error,
    };
  }

  /**
   * 捕获子组件中的错误
   * @param error 捕获到的错误对象
   * @param errorInfo React 错误信息
   */
  componentDidCatch(error: Error, errorInfo: ReactErrorInfo) {
    this.setState({
      hasError: true,
      error,
      errorInfo
    });

    // 如果提供了错误报告器，报告到 Error Explorer
    if (this.props.errorReporter) {
      try {
        this.props.errorReporter.reportError(error, {
          type: 'ReactError',
          componentStack: errorInfo.componentStack,
          reactErrorInfo: errorInfo,
        });
      } catch (reporterError) {
        // 如果错误报告器本身失败，记录到控制台但不抛出
        console.error('[ErrorBoundary] Failed to report error:', reporterError);
      }
    }

    // 如果提供了自定义错误处理器，调用它
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
  }

  /**
   * 渲染组件
   * 如果有错误，显示错误 UI；否则渲染子组件
   */
  render() {
    if (this.state.hasError) {
      // 自定义回退 UI
      if (this.props.fallback) {
        if (typeof this.props.fallback === 'function') {
          return this.props.fallback(this.state.error!, this.state.errorInfo!);
        }
        return this.props.fallback;
      }

      // 默认回退 UI
      return (
        <div style={{
          padding: '20px',
          border: '1px solid #ff6b6b',
          borderRadius: '4px',
          backgroundColor: '#ffe0e0',
          color: '#d63031',
          fontFamily: 'monospace',
        }}>
          <h2>⚠️ Something went wrong</h2>
          <details style={{ marginTop: '10px' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 'bold' }}>
              Error Details
            </summary>
            <pre style={{
              marginTop: '10px',
              padding: '10px',
              backgroundColor: '#f8f9fa',
              border: '1px solid #dee2e6',
              borderRadius: '4px',
              fontSize: '12px',
              overflow: 'auto',
            }}>
              {this.state.error?.message}
              {this.state.error?.stack && (
                <>
                  {'\n\nStack Trace:\n'}
                  {this.state.error.stack}
                </>
              )}
              {this.state.errorInfo?.componentStack && (
                <>
                  {'\n\nComponent Stack:\n'}
                  {this.state.errorInfo.componentStack}
                </>
              )}
            </pre>
          </details>
        </div>
      );
    }

    return this.props.children;
  }
}
