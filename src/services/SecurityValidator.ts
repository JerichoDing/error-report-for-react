export interface SecurityConfig {
  allowedDomains?: string[];
  requireHttps?: boolean;
  validateToken?: boolean;
  maxPayloadSize?: number;
}

/**
 * 安全验证器
 * 负责验证 API URL、项目令牌和负载大小，并清理敏感数据
 */
export class SecurityValidator {
  private config: SecurityConfig;

  constructor(config: SecurityConfig = {}) {
    this.config = {
      allowedDomains: [],
      requireHttps: true,
      validateToken: true,
      maxPayloadSize: 1024 * 1024, // 1MB default
      ...config,
    };
  }

  /**
   * 验证 API URL
   * @param url 要验证的 URL
   * @returns 验证结果对象
   */
  validateApiUrl(url: string): { isValid: boolean; error?: string } {
    try {
      const parsedUrl = new URL(url);
      
      // 检查协议
      if (this.config.requireHttps && parsedUrl.protocol !== 'https:') {
        return {
          isValid: false,
          error: 'API URL must use HTTPS in production environments',
        };
      }

      // 检查允许的域名
      if (this.config.allowedDomains && this.config.allowedDomains.length > 0) {
        const isAllowed = this.config.allowedDomains.some(domain => {
          // 支持通配符
          if (domain.startsWith('*.')) {
            const baseDomain = domain.substring(2);
            return parsedUrl.hostname.endsWith(baseDomain);
          }
          return parsedUrl.hostname === domain;
        });

        if (!isAllowed) {
          return {
            isValid: false,
            error: `Domain ${parsedUrl.hostname} is not in the allowed domains list`,
          };
        }
      }

      // 检查可疑的 URL
      if (this.isSuspiciousUrl(parsedUrl)) {
        return {
          isValid: false,
          error: 'URL appears to be suspicious or potentially malicious',
        };
      }

      return { isValid: true };
    } catch (error) {
      return {
        isValid: false,
        error: 'Invalid URL format',
      };
    }
  }

  /**
   * 验证项目令牌
   * @param token 要验证的令牌
   * @returns 验证结果对象
   */
  validateProjectToken(token: string): { isValid: boolean; error?: string } {
    if (!this.config.validateToken) {
      return { isValid: true };
    }

    // 基本令牌验证
    if (!token || typeof token !== 'string') {
      return {
        isValid: false,
        error: 'Project token is required and must be a string',
      };
    }

    // 检查令牌格式（基本验证）
    if (token.length < 8) {
      return {
        isValid: false,
        error: 'Project token appears to be too short',
      };
    }

    // 检查常见的测试/虚拟令牌
    const dummyTokens = [
      'test',
      'demo',
      'example',
      'placeholder',
      '12345',
      'abc123',
      'token',
    ];

    const lowerToken = token.toLowerCase();
    
    // 检查精确匹配
    if (dummyTokens.includes(lowerToken)) {
      return {
        isValid: false,
        error: 'Please use a valid project token, not a placeholder value',
      };
    }
    
    // 检查令牌是否包含虚拟模式
    if (dummyTokens.some(dummy => lowerToken.includes(dummy))) {
      return {
        isValid: false,
        error: 'Token contains suspicious patterns',
      };
    }

    // 检查可能暴露的密钥
    if (this.containsSuspiciousPatterns(token)) {
      return {
        isValid: false,
        error: 'Token contains suspicious patterns',
      };
    }

    return { isValid: true };
  }

  /**
   * 验证负载大小
   * @param payload 要验证的负载字符串
   * @returns 验证结果对象
   */
  validatePayloadSize(payload: string): { isValid: boolean; error?: string } {
    const size = new Blob([payload]).size;
    
    if (size > this.config.maxPayloadSize!) {
      return {
        isValid: false,
        error: `Payload size (${size} bytes) exceeds maximum allowed size (${this.config.maxPayloadSize} bytes)`,
      };
    }

    return { isValid: true };
  }

  /**
   * 清理数据中的敏感信息
   * @param data 要清理的数据对象
   * @returns 清理后的数据对象
   */
  sanitizeData(data: Record<string, any>): Record<string, any> {
    const sanitized = { ...data };
    
    // 移除潜在的敏感字段
    const sensitiveFields = [
      'password',
      'secret',
      'token',
      'key',
      'auth',
      'authorization',
      'cookie',
      'session',
      'credit_card',
      'creditcard',
      'social_security',
    ];

    const sanitizeObject = (obj: any, depth = 0): any => {
      if (depth > 10) return '[Max Depth Reached]'; // Prevent infinite recursion
      
      if (obj === null || obj === undefined) return obj;
      
      if (typeof obj === 'string') {
        // 清理潜在的敏感字符串
        return this.sanitizeString(obj);
      }
      
      if (Array.isArray(obj)) {
        return obj.map(item => sanitizeObject(item, depth + 1));
      }
      
      if (typeof obj === 'object') {
        const sanitizedObj: any = {};
        
        for (const [key, value] of Object.entries(obj)) {
          const lowerKey = key.toLowerCase();
          
          if (sensitiveFields.some(field => lowerKey.includes(field))) {
            sanitizedObj[key] = '[REDACTED]';
          } else {
            sanitizedObj[key] = sanitizeObject(value, depth + 1);
          }
        }
        
        return sanitizedObj;
      }
      
      return obj;
    };

    return sanitizeObject(sanitized);
  }

  private isSuspiciousUrl(url: URL): boolean {
    // Check for suspicious patterns
    const suspiciousPatterns = [
      /localhost/i,
      /127\.0\.0\.1/,
      /192\.168\./,
      /10\./,
      /172\.(1[6-9]|2[0-9]|3[0-1])\./,
      /\.local$/i,
    ];

    // Only flag as suspicious in production
    if (this.isProductionEnvironment()) {
      return suspiciousPatterns.some(pattern => pattern.test(url.hostname));
    }

    return false;
  }

  private containsSuspiciousPatterns(text: string): boolean {
    const suspiciousPatterns = [
      /^(test|demo|example)/i,
      /password/i,
      /secret/i,
      /private.*key/i,
      /aws.*key/i,
      /api.*key.*here/i,
    ];

    return suspiciousPatterns.some(pattern => pattern.test(text));
  }

  /**
   * 清理字符串中的敏感信息
   * @param str 要清理的字符串
   * @returns 清理后的字符串
   */
  private sanitizeString(str: string): string {
    // 移除或屏蔽潜在的敏感信息
    return str
      .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, '[EMAIL]')
      .replace(/\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g, '[CREDIT_CARD]')
      .replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[SSN]')
      .replace(/\b(?:password|secret|token|key)\s*[=:]\s*\S+/gi, '[REDACTED]');
  }

  private isProductionEnvironment(): boolean {
    return process.env.NODE_ENV === 'production' ||
           !['localhost', '127.0.0.1'].includes(window.location.hostname);
  }

  updateConfig(config: Partial<SecurityConfig>): void {
    this.config = { ...this.config, ...config };
  }
}