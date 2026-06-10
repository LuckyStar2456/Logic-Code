const { app, BrowserWindow, ipcMain, dialog, Menu, shell } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');
const treeKill = require('tree-kill');

let mainWindow;
let backendProcess;
let frontendProcess;
let loadingWindow;

const APP_TITLE = 'Logic Code - AI代码逻辑化工具';

function createLoadingWindow() {
  loadingWindow = new BrowserWindow({
    width: 450,
    height: 220,
    resizable: false,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  const loadingHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body {
          background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100vh;
          margin: 0;
          color: white;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        .logo {
          font-size: 28px;
          font-weight: bold;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          margin-bottom: 16px;
        }
        .loading-text {
          color: rgba(255, 255, 255, 0.7);
          font-size: 14px;
          margin-bottom: 4px;
        }
        .progress-detail {
          color: rgba(255, 255, 255, 0.5);
          font-size: 11px;
          min-height: 14px;
        }
        .progress-bar {
          width: 250px;
          height: 4px;
          background: rgba(255, 255, 255, 0.2);
          border-radius: 2px;
          margin-top: 16px;
          overflow: hidden;
        }
        .progress-fill {
          height: 100%;
          background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
          animation: loading 2s ease-in-out infinite;
        }
        @keyframes loading {
          0% { width: 0%; }
          50% { width: 70%; }
          100% { width: 100%; }
        }
        .spinner {
          width: 20px;
          height: 20px;
          border: 2px solid rgba(255, 255, 255, 0.2);
          border-top-color: #667eea;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          position: absolute;
          left: 50%;
          top: 50%;
          margin-left: -10px;
          margin-top: -10px;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .status-icon {
          display: inline-block;
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: #4ec9b0;
          margin-right: 6px;
          animation: pulse 1.5s ease-in-out infinite;
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      </style>
    </head>
    <body>
      <div class="logo">Logic Code</div>
      <div class="loading-text" id="loading-text">正在启动服务...</div>
      <div class="progress-detail" id="progress-detail"><span class="status-icon"></span>正在初始化...</div>
      <div class="progress-bar">
        <div class="progress-fill"></div>
      </div>
    </body>
    </html>
  `;

  loadingWindow.loadURL(`data:text/html;base64,${Buffer.from(loadingHtml).toString('base64')}`);
}

function updateLoadingText(text) {
  if (loadingWindow && loadingWindow.webContents) {
    loadingWindow.webContents.executeJavaScript(`document.getElementById('loading-text').textContent = '${text}';`);
  }
}

function updateProgressDetail(text) {
  if (loadingWindow && loadingWindow.webContents) {
    loadingWindow.webContents.executeJavaScript(`document.getElementById('progress-detail').innerHTML = '<span class="status-icon"></span>${text}';`);
  }
}

function closeLoadingWindow() {
  if (loadingWindow) {
    loadingWindow.close();
    loadingWindow = null;
  }
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    backgroundColor: '#1e1e1e',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      devTools: false,
      webSecurity: true,
      allowRunningInsecureContent: false
    },
    title: APP_TITLE,
    icon: path.join(__dirname, '../public/icon.ico'),
    frame: true,
    titleBarStyle: 'default',
    autoHideMenuBar: true,
    show: false
  });

  Menu.setApplicationMenu(null);

  mainWindow.loadURL('http://localhost:5173');

  mainWindow.on('ready-to-show', () => {
    closeLoadingWindow();
    mainWindow.show();
  });

  mainWindow.on('closed', function() {
    mainWindow = null;
    cleanupProcesses();
  });

  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    console.error(`Failed to load page: ${errorDescription} (code: ${errorCode})`);
    showErrorDialog('页面加载失败', `无法加载应用页面：${errorDescription}\n\n请检查：\n• 前端服务是否正常启动\n• 网络连接是否正常\n• 端口 5173 是否被占用`);
  });

  mainWindow.webContents.on('render-process-gone', (event, details) => {
    console.error(`Render process crashed: ${details.reason}`);
    showErrorDialog('渲染进程异常', `渲染进程意外退出：${details.reason}\n\n应用将尝试重新启动...`);
    app.relaunch();
    app.exit();
  });

  mainWindow.webContents.on('console-message', (event, level, message) => {
    if (level === 2) {
      console.warn(`Renderer Warning: ${message}`);
    } else if (level === 3) {
      console.error(`Renderer Error: ${message}`);
    }
  });
}

function showErrorDialog(title, message) {
  dialog.showErrorBox(title, message);
}

function cleanupProcesses() {
  console.log('Cleaning up processes...');
  
  const isWindows = process.platform === 'win32';
  
  if (backendProcess && backendProcess.pid) {
    console.log(`Killing backend process tree (PID: ${backendProcess.pid})`);
    if (isWindows) {
      // Windows: 使用 taskkill 强制终止进程树
      spawn('taskkill', ['/pid', backendProcess.pid.toString(), '/t', '/f']);
    } else {
      treeKill(backendProcess.pid, 'SIGTERM', (err) => {
        if (err) {
          console.error('Error killing backend:', err);
        } else {
          console.log('Backend process tree killed successfully');
        }
      });
    }
    backendProcess = null;
  }
  
  if (frontendProcess && frontendProcess.pid) {
    console.log(`Killing frontend process tree (PID: ${frontendProcess.pid})`);
    if (isWindows) {
      // Windows: 使用 taskkill 强制终止进程树
      spawn('taskkill', ['/pid', frontendProcess.pid.toString(), '/t', '/f']);
    } else {
      treeKill(frontendProcess.pid, 'SIGTERM', (err) => {
        if (err) {
          console.error('Error killing frontend:', err);
        } else {
          console.log('Frontend process tree killed successfully');
        }
      });
    }
    frontendProcess = null;
  }
  
  active_projects = {};
  console.log('Process cleanup completed');
}

function startBackend() {
  return new Promise((resolve, reject) => {
    const pythonPath = process.platform === 'win32' 
      ? 'C:\\Users\\97554\\AppData\\Local\\Programs\\Python\\Python311\\python.exe'
      : 'python3';
    const backendPath = path.join(__dirname, '../backend');
    
    updateLoadingText('启动后端服务...');
    updateProgressDetail('正在启动Python服务...');
    
    console.log('Using Python path:', pythonPath);
    console.log('Backend path:', backendPath);
    
    backendProcess = spawn(pythonPath, ['-m', 'uvicorn', 'app.main:app', '--reload', '--port', '8000'], {
      cwd: backendPath,
      stdio: 'pipe',
      shell: true,
      env: { ...process.env, PYTHONPATH: backendPath }
    });

    let startupComplete = false;
    const startupTimeout = setTimeout(() => {
      if (!startupComplete) {
        console.log('Backend startup timeout, but continuing...');
        updateProgressDetail('后端服务启动中（已超时，继续启动）');
        resolve();
      }
    }, 15000);

    backendProcess.stdout.on('data', (data) => {
      const output = data.toString();
      console.log(`Backend: ${output}`);
      
      if (output.includes('Installing') || output.includes('Requirement')) {
        const match = output.match(/Installing (.*?)(?:==| |\n)/);
        if (match) {
          updateProgressDetail(`正在安装依赖: ${match[1]}...`);
        }
      } else if (output.includes('Will watch for changes')) {
        updateProgressDetail('正在加载模块...');
      } else if (output.includes('Started reloader')) {
        updateProgressDetail('正在启动重载器...');
      } else if (output.includes('Uvicorn running on')) {
        updateProgressDetail('后端服务启动完成');
      }
      
      if (!startupComplete && (output.includes('Uvicorn running on') || output.includes('Application startup complete'))) {
        startupComplete = true;
        clearTimeout(startupTimeout);
        console.log('Backend startup detected');
        resolve();
      }
    });

    backendProcess.stderr.on('data', (data) => {
      const error = data.toString();
      console.error(`Backend Error: ${error}`);
      if (!startupComplete && error.includes('Error')) {
        clearTimeout(startupTimeout);
        reject(new Error(`后端启动失败: ${error}`));
      }
    });

    backendProcess.on('close', (code) => {
      console.log(`Backend process exited with code ${code}`);
      if (!startupComplete) {
        clearTimeout(startupTimeout);
        reject(new Error(`后端进程意外退出，代码: ${code}\n\n可能的原因：\n• Python环境未正确配置\n• 依赖未安装或版本不兼容\n• 端口8000被其他程序占用\n• 运行 fix_dependencies.bat 修复依赖`));
      }
    });

    backendProcess.on('error', (err) => {
      console.error(`Spawn error: ${err}`);
      clearTimeout(startupTimeout);
      reject(new Error(`启动后端进程失败: ${err.message}\n\n可能的原因：\n• Python未安装或未添加到PATH\n• 权限不足\n• 路径包含特殊字符或空格`));
    });
  });
}

function startFrontend() {
  return new Promise((resolve, reject) => {
    const frontendPath = path.join(__dirname, '../frontend');
    
    updateLoadingText('启动前端服务...');
    updateProgressDetail('正在启动Vite开发服务器...');
    
    frontendProcess = spawn('npm', ['run', 'dev'], {
      cwd: frontendPath,
      stdio: 'pipe',
      shell: true,
      env: { ...process.env, PORT: '5173' }
    });

    let startupComplete = false;
    const startupTimeout = setTimeout(() => {
      if (!startupComplete) {
        console.log('Frontend startup timeout, but continuing...');
        updateProgressDetail('前端服务启动中（已超时，继续启动）');
        resolve();
      }
    }, 20000);

    frontendProcess.stdout.on('data', (data) => {
      const output = data.toString();
      console.log(`Frontend: ${output}`);
      
      if (output.includes('installing') || output.includes('Installing')) {
        const match = output.match(/installing (.*?)(?:@| |\n)/);
        if (match) {
          updateProgressDetail(`正在安装依赖: ${match[1]}...`);
        }
      } else if (output.includes('esbuild') || output.includes('bundling')) {
        updateProgressDetail('正在打包资源...');
      } else if (output.includes('ready')) {
        updateProgressDetail('前端服务启动完成');
      }
      
      if (!startupComplete && (output.includes('VITE') || output.includes('ready'))) {
        startupComplete = true;
        clearTimeout(startupTimeout);
        resolve();
      }
    });

    frontendProcess.stderr.on('data', (data) => {
      const error = data.toString();
      console.error(`Frontend Error: ${error}`);
      if (!startupComplete && error.includes('Error')) {
        clearTimeout(startupTimeout);
        reject(new Error(`前端启动失败: ${error}`));
      }
    });

    frontendProcess.on('close', (code) => {
      console.log(`Frontend process exited with code ${code}`);
      if (!startupComplete) {
        clearTimeout(startupTimeout);
        reject(new Error(`前端进程意外退出，代码: ${code}\n\n可能的原因：\n• Node.js环境未正确配置\n• npm依赖未安装\n• 端口5173被其他程序占用\n• 运行 npm install 安装依赖`));
      }
    });
  });
}

async function startApplication() {
  try {
    createLoadingWindow();
    updateLoadingText('正在初始化...');
    updateProgressDetail('准备启动环境...');
    
    await startBackend();
    updateLoadingText('后端服务已启动');
    updateProgressDetail('后端API服务运行在 http://localhost:8000');
    
    await startFrontend();
    updateLoadingText('前端服务已启动');
    updateProgressDetail('前端界面运行在 http://localhost:5173');
    
    updateLoadingText('正在打开应用...');
    updateProgressDetail('正在加载主窗口...');
    
    setTimeout(() => {
      createMainWindow();
    }, 1000);
    
  } catch (error) {
    console.error('Application startup failed:', error.message);
    closeLoadingWindow();
    
    const errorTitle = getErrorTitle(error.message);
    const errorDetails = getErrorDetails(error.message);
    
    dialog.showErrorBox(errorTitle, errorDetails);
    cleanupProcesses();
    app.exit(1);
  }
}

function getErrorTitle(message) {
  if (message.includes('后端')) {
    return '后端服务启动失败';
  }
  if (message.includes('前端')) {
    return '前端服务启动失败';
  }
  if (message.includes('超时')) {
    return '服务启动超时';
  }
  return '启动失败';
}

function getErrorDetails(message) {
  let details = `📋 错误详情：\n${message}\n\n`;
  
  if (message.includes('后端') || message.includes('Python')) {
    details += `🔧 后端服务问题排查：\n`;
    details += `• 请确保已安装 Python 3.11+ \n`;
    details += `• 运行命令: python --version 检查版本\n`;
    details += `• 运行命令: cd backend && pip install -r requirements.txt\n`;
    details += `• 手动启动测试: cd backend && python -m uvicorn app.main:app --reload --port 8000\n`;
  }
  
  if (message.includes('前端') || message.includes('npm') || message.includes('Vite')) {
    details += `🔧 前端服务问题排查：\n`;
    details += `• 请确保已安装 Node.js 18+\n`;
    details += `• 运行命令: node --version 检查版本\n`;
    details += `• 运行命令: npm install 安装依赖\n`;
    details += `• 手动启动测试: cd frontend && npm run dev\n`;
  }
  
  if (message.includes('超时')) {
    details += `⏱️ 超时问题处理：\n`;
    details += `• 服务启动可能需要较长时间，请耐心等待\n`;
    details += `• 检查端口 8000 和 5173 是否被其他程序占用\n`;
    details += `• 尝试关闭其他占用这些端口的程序\n`;
  }
  
  details += `\n📁 日志文件位置：\n`;
  details += `• 项目根目录 /logs/error_*.log\n`;
  details += `• 项目根目录 /logs/warning_*.log\n`;
  
  details += `\n💡 快速修复建议：\n`;
  details += `1. 运行 fix_dependencies.bat 自动修复依赖\n`;
  details += `2. 使用 python start.py 命令重新启动\n`;
  details += `3. 如果问题持续，请检查网络连接和防火墙设置\n`;
  
  details += `\n📞 如需帮助，请提供以下信息：\n`;
  details += `• 完整的错误信息\n`;
  details += `• Python 和 Node.js 版本\n`;
  details += `• 操作系统版本\n`;
  
  return details;
}

ipcMain.handle('select-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory'],
    title: '选择项目目录',
    message: '请选择要分析的代码项目目录'
  });
  
  if (result.canceled) {
    return null;
  }
  
  return result.filePaths[0];
});

ipcMain.handle('get-app-path', () => {
  return app.getPath('userData');
});

ipcMain.handle('show-error', (event, title, message) => {
  dialog.showErrorBox(title, message);
});

app.whenReady().then(startApplication);

app.on('window-all-closed', function() {
  if (process.platform !== 'darwin') {
    cleanupProcesses();
    app.quit();
  }
});

app.on('activate', function() {
  if (mainWindow === null) {
    createMainWindow();
  }
});

app.on('before-quit', cleanupProcesses);