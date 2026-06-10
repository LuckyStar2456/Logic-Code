#!/usr/bin/env python3
import os
import sys
import subprocess
import signal
import time
import platform
from pathlib import Path


def print_banner():
    print("=" * 40)
    print("  Logic Code - AI代码逻辑化工具")
    print("=" * 40)
    print()


def check_command(cmd):
    try:
        result = subprocess.run(
            cmd,
            shell=True,
            capture_output=True,
            text=True,
            timeout=10
        )
        return result.returncode == 0, result.stdout.strip()
    except Exception:
        return False, ""


def check_environment():
    print("[1/5] 检查环境...")
    
    node_ok, node_ver = check_command("node --version")
    if not node_ok:
        print("  [错误] Node.js 未安装，请先安装 Node.js 18+")
        print("  下载地址: https://nodejs.org/")
        return False
    print(f"  [成功] Node.js: {node_ver}")
    
    python_ok, python_ver = check_command("python --version")
    if not python_ok:
        python_ok, python_ver = check_command("python3 --version")
    if not python_ok:
        print("  [错误] Python 未安装，请先安装 Python 3.11+")
        print("  下载地址: https://www.python.org/")
        return False
    print(f"  [成功] Python: {python_ver}")
    
    return True


def check_and_install_dependencies(project_root):
    print("[2/5] 检查依赖...")
    
    root_node_modules = project_root / "node_modules"
    if not root_node_modules.exists():
        print("  正在安装根目录 npm 依赖...")
        try:
            subprocess.run("npm install", shell=True, cwd=project_root, check=True)
        except subprocess.CalledProcessError:
            print("  [错误] 根目录 npm 依赖安装失败")
            return False
        print("  [成功] 根目录 npm 依赖已安装")
    else:
        print("  [成功] 根目录 npm 依赖已安装")
    
    frontend_node_modules = project_root / "frontend" / "node_modules"
    if not frontend_node_modules.exists():
        print("  正在安装前端 npm 依赖...")
        try:
            subprocess.run("npm install", shell=True, cwd=project_root / "frontend", check=True)
        except subprocess.CalledProcessError:
            print("  [错误] 前端 npm 依赖安装失败")
            return False
        print("  [成功] 前端 npm 依赖已安装")
    else:
        print("  [成功] 前端 npm 依赖已安装")
    
    backend_dir = project_root / "backend"
    try:
        subprocess.run(
            ["python", "-c", "import uvicorn"],
            cwd=backend_dir,
            capture_output=True,
            check=True
        )
    except subprocess.CalledProcessError:
        print("  正在安装后端 Python 依赖...")
        try:
            subprocess.run("pip install -r requirements.txt", shell=True, cwd=backend_dir, check=True)
        except subprocess.CalledProcessError:
            print("  [错误] 后端 Python 依赖安装失败")
            return False
        print("  [成功] 后端 Python 依赖已安装")
    else:
        print("  [成功] 后端 Python 依赖已安装")
    
    return True


def kill_process_on_port(port):
    system = platform.system()
    try:
        if system == "Windows":
            result = subprocess.run(
                f"netstat -ano | findstr :{port}",
                shell=True,
                capture_output=True,
                text=True
            )
            if result.stdout:
                for line in result.stdout.strip().split("\n"):
                    parts = line.split()
                    if parts:
                        pid = parts[-1]
                        subprocess.run(f"taskkill /F /PID {pid}", shell=True, capture_output=True)
                        print(f"  已终止占用端口 {port} 的进程 (PID: {pid})")
        else:
            result = subprocess.run(
                f"lsof -ti :{port}",
                shell=True,
                capture_output=True,
                text=True
            )
            if result.stdout.strip():
                for pid in result.stdout.strip().split("\n"):
                    subprocess.run(f"kill -9 {pid}", shell=True, capture_output=True)
                    print(f"  已终止占用端口 {port} 的进程 (PID: {pid})")
    except Exception:
        pass


def main():
    print_banner()
    
    project_root = Path(__file__).parent.resolve()
    os.chdir(project_root)
    
    if not check_environment():
        input("\n按回车键退出...")
        return
    
    if not check_and_install_dependencies(project_root):
        input("\n按回车键退出...")
        return
    
    print("[3/5] 清理端口...")
    kill_process_on_port(8000)
    kill_process_on_port(5173)
    
    print()
    print("[4/5] 启动服务...")
    print()
    print("服务信息:")
    print("  * 后端 API: http://localhost:8000")
    print("  * 前端界面: http://localhost:5173")
    print("  * Electron 桌面应用")
    print()
    print("按 Ctrl+C 停止所有服务")
    print()
    print("[5/5] 正在启动...")
    print()
    
    try:
        subprocess.run("npm run dev", shell=True, cwd=project_root)
    except KeyboardInterrupt:
        print()
        print("正在停止所有服务...")
        time.sleep(1)
        print("所有服务已停止")
    except Exception as e:
        print(f"启动失败: {e}")
        input("\n按回车键退出...")


if __name__ == "__main__":
    main()
