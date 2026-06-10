interface LogEntry {
  timestamp: string;
  level: 'error' | 'warning' | 'info';
  source: 'frontend' | 'backend';
  message: string;
  stack?: string;
}

class Logger {
  private logs: LogEntry[] = [];
  private maxLogs: number = 1000;
  private logDir: string | null = null;

  constructor() {
    this.loadStoredLogs();
    this.setupGlobalHandlers();
  }

  private loadStoredLogs() {
    try {
      const stored = localStorage.getItem('logic_code_logs');
      if (stored) {
        this.logs = JSON.parse(stored);
      }
    } catch (e) {
      console.error('Failed to load stored logs:', e);
    }
  }

  private saveLogs() {
    try {
      const logsToStore = this.logs.slice(-this.maxLogs);
      localStorage.setItem('logic_code_logs', JSON.stringify(logsToStore));
    } catch (e) {
      console.error('Failed to save logs:', e);
    }
  }

  private setupGlobalHandlers() {
    const originalConsoleError = console.error.bind(console);
    const originalConsoleWarn = console.warn.bind(console);

    console.error = (...args: any[]) => {
      this.error('frontend', args.join(' '), undefined);
      originalConsoleError(...args);
    };

    console.warn = (...args: any[]) => {
      this.warning('frontend', args.join(' '));
      originalConsoleWarn(...args);
    };

    window.addEventListener('error', (event) => {
      this.error('frontend', event.message, event.error?.stack);
    });

    window.addEventListener('unhandledrejection', (event) => {
      this.error('frontend', `Unhandled promise rejection: ${event.reason}`);
    });
  }

  private addLog(level: 'error' | 'warning' | 'info', source: 'frontend' | 'backend', message: string, stack?: string) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      source,
      message,
      stack,
    };

    this.logs.push(entry);
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }

    this.saveLogs();
    this.exportToFileIfNeeded();
  }

  info(source: 'frontend' | 'backend', message: string) {
    this.addLog('info', source, message);
  }

  warning(source: 'frontend' | 'backend', message: string) {
    this.addLog('warning', source, message);
  }

  error(source: 'frontend' | 'backend', message: string, stack?: string) {
    this.addLog('error', source, message, stack);
  }

  getLogs(level?: 'error' | 'warning') {
    if (level) {
      return this.logs.filter(log => log.level === level);
    }
    return this.logs;
  }

  clearLogs() {
    this.logs = [];
    localStorage.removeItem('logic_code_logs');
  }

  private async exportToFileIfNeeded() {
    // 警告：renderer 进程中无法使用 Node.js 模块进行文件操作
    // 如果需要文件导出，应该通过 IPC 调用主进程
    // 这里直接跳过，避免错误
    return;
  }

  exportLogs(): string {
    const logsJson = JSON.stringify(this.logs, null, 2);
    const blob = new Blob([logsJson], { type: 'application/json' });
    return URL.createObjectURL(blob);
  }
}

export const logger = new Logger();
