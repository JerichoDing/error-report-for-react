# React Error Reporter

## 功能特性

- 🚀 **易于集成**：使用 React Context API 的简单设置
- 🛡️ **错误边界**：内置的 React Error Boundary 组件
- 🍞 **面包屑**：自动跟踪用户操作、导航和 HTTP 请求
- 🎯 **TypeScript 支持**：完全使用 TypeScript 类型化
- 🔧 **可定制**：灵活的配置选项
- 📊 **性能跟踪**：可选的性能指标收集
- 🐛 **调试模式**：开发友好的调试功能
- 🔄 **重试逻辑**：失败请求的指数退避重试机制
- 🚦 **速率限制**：防止垃圾邮件和重复错误报告
- 📡 **离线支持**：离线时排队错误，在线时发送
- ⚡ **性能优化**：最小化打包体积，支持 tree-shaking
- 🧹 **内存高效**：自动清理和资源管理

## 安装

```bash
npm install error-explorer-react-reporter
```

## 本地开发

如果您想要参与本项目的开发或进行本地调试，请按照以下步骤操作。

### 项目结构

```text
ErrorReportReactSDK/
├── src/                    # 源代码目录
│   ├── components/         # React 组件
│   │   └── ErrorBoundary.tsx
│   ├── hooks/             # React Hooks
│   │   ├── ErrorReporterProvider.tsx
│   │   └── useErrorReporter.ts
│   ├── services/          # 核心服务
│   │   ├── ErrorReporter.ts
│   │   ├── BreadcrumbManager.ts
│   │   ├── RetryManager.ts
│   │   ├── RateLimiter.ts
│   │   ├── OfflineManager.ts
│   │   ├── SecurityValidator.ts
│   │   ├── SDKMonitor.ts
│   │   ├── QuotaManager.ts
│   │   ├── BatchManager.ts
│   │   ├── CompressionService.ts
│   │   └── CircuitBreaker.ts
│   ├── types/             # TypeScript 类型定义
│   │   └── index.ts
│   ├── utils/             # 工具函数
│   │   ├── index.ts
│   │   └── performance.ts
│   └── index.ts           # 主入口文件
├── tests/                 # 测试文件
│   ├── components/
│   ├── services/
│   ├── integration/
│   └── setup.ts
├── dist/                  # 构建输出目录
├── coverage/              # 测试覆盖率报告
├── package.json
├── tsconfig.json          # TypeScript 配置
├── rollup.config.js       # Rollup 构建配置
└── jest.config.js         # Jest 测试配置
```

### 环境要求

- Node.js >= 16.0.0
- npm >= 7.0.0
- React >= 16.8.0（作为 peer dependency）

### 克隆和安装

```bash
# 克隆仓库
git clone https://github.com/your-org/error-explorer.git
cd error-explorer/packages/react-sdk

# 安装依赖
npm install
```

### 开发模式

使用 watch 模式进行开发，代码变更会自动重新构建：

```bash
npm run dev
```

这将启动 Rollup 的 watch 模式，监听 `src/` 目录下的文件变化并自动重新构建到 `dist/` 目录。

### 构建项目

构建生产版本：

```bash
npm run build
```

这将生成以下文件：

- `dist/index.js` - CommonJS 格式
- `dist/index.esm.js` - ES Module 格式
- `dist/index.d.ts` - TypeScript 类型定义文件
- 对应的 source map 文件

### 运行测试

```bash
# 运行所有测试
npm test

# 监听模式运行测试
npm run test:watch

# 生成测试覆盖率报告
npm run test:coverage
```

测试覆盖率报告会生成在 `coverage/` 目录下，您可以在浏览器中打开 `coverage/index.html` 查看详细的覆盖率信息。

### 类型检查

检查 TypeScript 类型错误：

```bash
npm run typecheck
```

### 代码检查

```bash
# 检查代码规范
npm run lint

# 自动修复代码规范问题
npm run lint:fix
```

### 验证所有检查

运行所有验证（lint、类型检查、测试）：

```bash
npm run validate
```

### 在本地项目中测试 SDK

如果您想在另一个 React 项目中使用本地开发的 SDK 版本，可以使用 `npm link`：

**1. 在 SDK 项目中创建链接：**

```bash
# 在 ErrorReportReactSDK 目录下
npm run build
npm link
```

**2. 在您的测试项目中链接 SDK：**

```bash
# 在您的 React 项目目录下
npm link error-explorer-react-reporter
```

**3. 使用完成后取消链接：**

```bash
# 在您的 React 项目目录下
npm unlink error-explorer-react-reporter

# 在 SDK 项目目录下
npm unlink
```

### 调试技巧

1. **启用调试模式**：在配置中设置 `debug: true` 以查看详细的调试日志
2. **使用浏览器开发者工具**：检查网络请求和控制台日志
3. **查看构建输出**：检查 `dist/` 目录下的构建文件
4. **运行集成测试**：使用 `node test-integration.js` 验证所有服务是否正确集成

### 提交代码前

在提交代码前，请确保：

```bash
# 运行所有检查
npm run validate

# 确保所有测试通过
npm test

# 确保没有类型错误
npm run typecheck

# 确保代码符合规范
npm run lint
```

## 快速开始

### 1. 使用 ErrorReporterProvider 包装您的应用

```tsx
import React from 'react';
import { ErrorReporterProvider } from 'error-explorer-react-reporter';

function App() {
  return (
    <ErrorReporterProvider
      config={{
        projectToken: 'your-project-token',
        apiUrl: 'https://error-explorer.com',
        environment: 'production',
        debug: process.env.NODE_ENV === 'development',
      }}
    >
      <YourApp />
    </ErrorReporterProvider>
  );
}
```

### 2. 添加错误边界（可选）

```tsx
import React from 'react';
import { ErrorBoundary, useErrorReporter } from 'error-explorer-react-reporter';

function YourApp() {
  const { errorReporter } = useErrorReporter();

  return (
    <ErrorBoundary
      errorReporter={errorReporter}
      fallback={<div>Something went wrong!</div>}
    >
      <YourComponents />
    </ErrorBoundary>
  );
}
```

### 3. 在组件中使用 hook

```tsx
import React from 'react';
import { useErrorReporter } from 'error-explorer-react-reporter';

function MyComponent() {
  const { reportError, reportMessage, addBreadcrumb, logUserAction } = useErrorReporter();

  const handleClick = async () => {
    try {
      // Log user action
      logUserAction('button_click', { buttonId: 'submit-form' });
      
      // Some operation that might fail
      await riskyOperation();
    } catch (error) {
      // Report the error
      await reportError(error, { context: 'form_submission' });
    }
  };

  const handleCustomReport = () => {
    // Report custom message
    reportMessage('Custom tracking event', 'info', { userId: '123' });
  };

  return (
    <div>
      <button onClick={handleClick}>Submit</button>
      <button onClick={handleCustomReport}>Track Event</button>
    </div>
  );
}
```

## 配置

```tsx
interface ErrorReporterConfig {
  projectToken: string;           // 您的 Error Explorer 项目令牌
  apiUrl: string;                // 您的 Error Explorer 实例 URL
  environment?: string;          // 环境（production, staging, development）
  enabled?: boolean;             // 启用/禁用错误报告（默认：true）
  userId?: string;               // 当前用户 ID
  userEmail?: string;            // 当前用户邮箱
  customData?: Record<string, any>; // 自定义元数据
  debug?: boolean;               // 启用调试日志（默认：false）
  maxBreadcrumbs?: number;       // 保留的最大面包屑数量（默认：50）
  commitHash?: string;           // 当前构建的 git commit hash
  version?: string;              // 您的应用程序版本（默认：'1.0.0'）
  projectName?: string;          // 您的项目名称（默认：'react-app'）
  
  // 速率限制选项
  maxRequestsPerMinute?: number; // 每分钟最大请求数（默认：10）
  duplicateErrorWindow?: number; // 防止重复错误的窗口时间（默认：5000ms）
  
  // 重试配置
  maxRetries?: number;           // 最大重试次数（默认：3）
  initialRetryDelay?: number;    // 初始重试延迟（默认：1000ms）
  maxRetryDelay?: number;        // 最大重试延迟（默认：30000ms）
  
  // 离线支持
  enableOfflineSupport?: boolean;  // 启用离线队列（默认：true）
  maxOfflineQueueSize?: number;    // 最大排队错误数（默认：50）
  offlineQueueMaxAge?: number;     // 排队错误的最大保留时间（默认：24h）
}
```

### 提供 Commit Hash

为了将错误与源代码关联，您应该提供当前构建的 git commit hash。您可以在构建过程中通过设置环境变量来实现。

**1. 获取 commit hash：**
```bash
export REACT_APP_COMMIT_HASH=$(git rev-parse HEAD)
```

**2. 在配置中使用：**
```tsx
<ErrorReporterProvider
  config={{
    // ... other config
    commitHash: process.env.REACT_APP_COMMIT_HASH,
  }}
>
  <YourApp />
</ErrorReporterProvider>
```

## API 参考

### useErrorReporter Hook

```tsx
const {
  reportError,      // 报告一个 Error 对象
  reportMessage,    // 报告自定义消息
  addBreadcrumb,    // 添加自定义面包屑
  logUserAction,    // 记录用户交互
  logNavigation,    // 记录导航变化
  setUserId,        // 设置当前用户 ID
  setUserEmail,     // 设置当前用户邮箱
  setCustomData,    // 设置自定义元数据
  clearBreadcrumbs, // 清除所有面包屑
  isEnabled,        // 检查是否启用了报告
  
  // 新的高级方法
  getStats,         // 获取报告器统计信息
  flushQueue,       // 手动刷新离线队列
  updateConfig,     // 运行时更新配置
} = useErrorReporter();
```

### 方法

#### `reportError(error: Error, additionalData?: Record<string, any>)`
报告一个 Error 对象，可包含额外的上下文信息。

#### `reportMessage(message: string, level?: 'info' | 'warning' | 'error', additionalData?: Record<string, any>)`
报告一个带有严重级别的自定义消息。

#### `addBreadcrumb(message: string, category?: string, level?: 'info' | 'warning' | 'error' | 'debug', data?: Record<string, any>)`
添加自定义面包屑以跟踪用户旅程。

#### `logUserAction(action: string, data?: Record<string, any>)`
记录用户交互，如点击、表单提交等。

#### `logNavigation(from: string, to: string, data?: Record<string, any>)`
记录 SPA 中的导航变化。

#### `getStats()`
获取当前报告器统计信息，包括队列大小、在线状态和速率限制信息。

```tsx
const stats = getStats();
console.log(stats);
// {
//   queueSize: 3,
//   isOnline: true,
//   rateLimitRemaining: 7,
//   rateLimitReset: 1640995200000
// }
```

#### `flushQueue()`
手动处理离线队列（对关键错误很有用）。

```tsx
await flushQueue();
```

#### `updateConfig(updates: Partial<ErrorReporterConfig>)`
在运行时更新配置。

```tsx
updateConfig({
  userId: 'new-user-id',
  environment: 'staging',
  debug: true
});
```

### ErrorBoundary 组件

```tsx
<ErrorBoundary
  errorReporter={errorReporter}  // ErrorReporter 实例
  fallback={<CustomErrorUI />}   // 自定义错误 UI
  onError={(error, errorInfo) => {}} // 自定义错误处理程序
>
  <YourComponent />
</ErrorBoundary>
```

## 自动跟踪

SDK 自动跟踪：

- **未处理的 JavaScript 错误**
- **未处理的 Promise 拒绝**
- **控制台错误和警告**（作为面包屑）
- **HTTP 请求**（fetch API，作为面包屑）
- **导航变化**（使用事件监听器优化，作为面包屑）
- **速率限制**（防止垃圾邮件和重复错误）
- **离线错误**（排队并在重新上线时发送）

## 面包屑

面包屑帮助您了解导致错误的原因：

```tsx
// 自动面包屑
// - Navigation: /home → /profile
// - HTTP: GET /api/user (200)
// - User action: button_click
// - Console error: TypeError: Cannot read property...

// 手动面包屑
addBreadcrumb('User opened settings', 'navigation', 'info');
addBreadcrumb('Form validation failed', 'validation', 'warning', {
  field: 'email',
  value: 'invalid-email'
});
```

## TypeScript 支持

该包完全类型化。根据需要导入类型：

```tsx
import type {
  ErrorReporterConfig,
  Breadcrumb,
  ErrorContext,
  UseErrorReporter,
} from 'error-explorer-react-reporter';
```

## 环境特定配置

```tsx
const config: ErrorReporterConfig = {
  projectToken: process.env.REACT_APP_ERROR_EXPLORER_TOKEN!,
  apiUrl: process.env.REACT_APP_ERROR_EXPLORER_URL!,
  environment: process.env.NODE_ENV,
  enabled: process.env.NODE_ENV === 'production',
  debug: process.env.NODE_ENV === 'development',
  userId: getCurrentUserId(),
  customData: {
    version: process.env.REACT_APP_VERSION,
    buildDate: process.env.REACT_APP_BUILD_DATE,
  },
};
```

## 高级功能

### 速率限制和重复预防

SDK 自动防止垃圾邮件和重复错误：

```tsx
<ErrorReporterProvider
  config={{
    // ... other config
    maxRequestsPerMinute: 20,        // 允许每分钟最多 20 个错误
    duplicateErrorWindow: 10000,     // 10 秒内防止相同错误
  }}
>
```

### 离线支持

错误在离线时自动排队，在连接恢复时发送：

```tsx
<ErrorReporterProvider
  config={{
    // ... other config
    enableOfflineSupport: true,      // 启用离线队列
    maxOfflineQueueSize: 100,        // 最多排队 100 个错误
    offlineQueueMaxAge: 86400000,    // 保留 24 小时
  }}
>
```

### 重试逻辑

失败的请求会自动使用指数退避进行重试：

```tsx
<ErrorReporterProvider
  config={{
    // ... other config
    maxRetries: 5,                   // 最多重试 5 次
    initialRetryDelay: 2000,         // 从 2 秒延迟开始
    maxRetryDelay: 60000,            // 最大 1 分钟延迟
  }}
>
```

### 性能监控

实时监控 SDK 的性能：

```tsx
const { getStats } = useErrorReporter();

useEffect(() => {
  const interval = setInterval(() => {
    const stats = getStats();
    if (stats.queueSize > 10) {
      console.warn('Error queue is growing:', stats);
    }
  }, 30000);
  
  return () => clearInterval(interval);
}, [getStats]);
```

### 打包体积优化

对于最小化应用，使用轻量级版本：

```tsx
import { createMinimalErrorReporter } from 'error-explorer-react-reporter';

const minimalReporter = createMinimalErrorReporter();
```

## 故障排除

### 常见问题

#### "Invalid hook call" 错误
这通常意味着 React 与 SDK 一起被打包。确保 React 被列为 peer dependency 且不包含在打包中：
```bash
npm ls react  # 应该只显示一个 React 版本
```

#### CORS 错误
如果您看到 CORS 错误，SDK 会自动仅使用标准标头（`Content-Type: application/json`）以避免 CORS 预检问题。

#### 速率限制
如果由于速率限制而丢弃错误，请调整配置：
```tsx
config={{
  maxRequestsPerMinute: 100,        // 从默认的 10 增加到 100
  duplicateErrorWindow: 1000,       // 从默认的 5000ms 减少到 1000ms
}}
```

#### 本地开发
对于本地测试，禁用 HTTPS 要求并增加配额：
```tsx
config={{
  debug: true,
  maxRequestsPerMinute: 100,
  duplicateErrorWindow: 1000,
  requireHttps: false,              // 在开发中允许 HTTP
}}
```

## 最佳实践

1. **仅在生产或预发布环境中启用**
2. **在可用时设置用户上下文**，以便更好地进行错误分组
3. **策略性地使用面包屑**来跟踪重要的用户旅程
4. **在开发中不要报告错误**，除非需要测试
5. **提供有意义的错误上下文**，包含额外数据
6. **使用错误边界**来捕获 React 组件错误
7. **监控队列大小**，特别是在连接较差的应用程序中
8. **根据您的错误量预期配置速率限制**
9. **清理资源**，在卸载时调用 `destroy()`
10. **使用适合您网络条件的重试配置**

## 许可证

MIT
