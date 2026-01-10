import { Breadcrumb } from '../types';

/**
 * 面包屑管理器
 * 负责收集和管理错误发生前的用户操作轨迹
 */
export class BreadcrumbManager {
  private breadcrumbs: Breadcrumb[] = [];
  private maxBreadcrumbs: number = 50;

  /**
   * 构造函数
   * @param maxBreadcrumbs 最大面包屑数量，默认 50
   */
  constructor(maxBreadcrumbs: number = 50) {
    this.maxBreadcrumbs = maxBreadcrumbs;
  }

  /**
   * 添加面包屑记录
   * @param message 面包屑消息
   * @param category 面包屑类别，默认 'custom'
   * @param level 日志级别，默认 'info'
   * @param data 额外数据
   */
  addBreadcrumb(
    message: string,
    category: string = 'custom',
    level: Breadcrumb['level'] = 'info',
    data?: Record<string, any>
  ): void {
    const breadcrumb: Breadcrumb = {
      timestamp: Date.now(),
      message,
      category,
      level,
      data,
    };

    this.breadcrumbs.push(breadcrumb);

    // 只保留最新的面包屑
    if (this.breadcrumbs.length > this.maxBreadcrumbs) {
      this.breadcrumbs = this.breadcrumbs.slice(-this.maxBreadcrumbs);
    }
  }

  /**
   * 获取所有面包屑
   * @returns 面包屑数组的副本
   */
  getBreadcrumbs(): Breadcrumb[] {
    return [...this.breadcrumbs];
  }

  /**
   * 清空所有面包屑
   */
  clearBreadcrumbs(): void {
    this.breadcrumbs = [];
  }

  // ========== 便捷方法：常见面包屑类型 ==========
  
  /**
   * 记录导航变化
   * @param from 来源路径
   * @param to 目标路径
   * @param data 额外数据
   */
  logNavigation(from: string, to: string, data?: Record<string, any>): void {
    this.addBreadcrumb(
      `Navigation: ${from} → ${to}`,
      'navigation',
      'info',
      { from, to, ...data }
    );
  }

  /**
   * 记录用户操作
   * @param action 操作名称
   * @param data 额外数据
   */
  logUserAction(action: string, data?: Record<string, any>): void {
    this.addBreadcrumb(
      `User action: ${action}`,
      'user',
      'info',
      { action, ...data }
    );
  }

  /**
   * 记录 HTTP 请求
   * @param method HTTP 方法
   * @param url 请求 URL
   * @param statusCode 状态码
   * @param data 额外数据
   */
  logHttpRequest(
    method: string,
    url: string,
    statusCode?: number,
    data?: Record<string, any>
  ): void {
    const level = statusCode && statusCode >= 400 ? 'error' : 'info';
    this.addBreadcrumb(
      `${method} ${url}${statusCode ? ` (${statusCode})` : ''}`,
      'http',
      level,
      { method, url, statusCode, ...data }
    );
  }

  /**
   * 记录控制台输出
   * @param level 日志级别
   * @param message 消息内容
   * @param data 额外数据
   */
  logConsole(level: string, message: string, data?: Record<string, any>): void {
    this.addBreadcrumb(
      `Console ${level}: ${message}`,
      'console',
      level === 'error' ? 'error' : level === 'warn' ? 'warning' : 'info',
      { level, ...data }
    );
  }

  /**
   * 记录点击事件
   * @param element 被点击的元素
   * @param data 额外数据
   */
  logClick(element: string, data?: Record<string, any>): void {
    this.addBreadcrumb(
      `Clicked: ${element}`,
      'ui',
      'info',
      { element, ...data }
    );
  }
}