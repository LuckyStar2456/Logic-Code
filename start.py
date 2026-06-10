#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import os
import sys
import subprocess
import signal
import time
import platform
import shutil
import logging
from datetime import datetime
from pathlib import Path
import requests

sys.stdout.reconfigure(encoding='utf-8')
sys.stderr.reconfigure(encoding='utf-8')


def get_project_root():
    if getattr(sys, 'frozen', False):
        return Path(sys.executable).parent
    return Path(__file__).parent


PROJECT_ROOT = get_project_root()

backend_process = None
frontend_process = None


class Colors:
    HEADER = '\033[95m'
    BLUE = '\033[94m'
    CYAN = '\033[96m'
    GREEN = '\033[92m'
    YELLOW = '\033[93m'
    RED = '\033[91m'
    ENDC = '\033[0m'
    BOLD = '\033[1m'


def setup_logging():
    log_dir = Path(__file__).parent / "logs"
    log_dir.mkdir(exist_ok=True)
    
    log_filename = f"startup_{datetime.now().strftime('%Y%m%d_%H%M%S')}.log"
    log_path = log_dir / log_filename
    
    logger = logging.getLogger("LogicCodeStartup")
    logger.setLevel(logging.DEBUG)
    
    file_handler = logging.FileHandler(log_path, encoding='utf-8')
    file_handler.setLevel(logging.DEBUG)
    
    console_handler = logging.StreamHandler()
    console_handler.setLevel(logging.INFO)
    
    file_formatter = logging.Formatter(
        '%(asctime)s - %(levelname)s - %(message)s',
        datefmt='%Y-%m-%d %H:%M:%S'
    )
    
    console_formatter = logging.Formatter('%(message)s')
    
    file_handler.setFormatter(file_formatter)
    console_handler.setFormatter(console_formatter)
    
    logger.addHandler(file_handler)
    logger.addHandler(console_handler)
    
    return logger, log_path


logger, log_file_path = setup_logging()


def log_info(message):
    logger.info(message)


def log_success(message):
    logger.info(f"[SUCCESS] {message}")


def log_warning(message):
    logger.warning(f"[WARNING] {message}")


def log_error(message):
    logger.error(f"[ERROR] {message}")


def log_debug(message):
    logger.debug(f"[DEBUG] {message}")


def print_banner():
    banner = f"""
{Colors.CYAN}{Colors.BOLD}
╔═══════════════════════════════════════════════════════════════╗
║                                                               ║
║   ██╗    ██╗ █████╗ ██████╗ ███╗   ██╗██╗███╗   ██╗ ██████╗  ║
║   ██║    ██║██╔══██╗██╔══██╗████╗  ██║██║████╗  ██║██╔════╝  ║
║   ██║ █╗ ██║███████║██████╔╝██╔██╗ ██║██║██╔██╗ ██║██║  ███╗ ║
║   ██║███╗██║██╔══██║██╔══██╗██║╚██╗██║██║██║╚██╗██║██║   ██║ ║
║   ╚███╔███╔╝██║  ██║██║  ██║██║ ╚████║██║██║ ╚████║╚██████╔╝  ║
║    ╚══╝╚══╝ ╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝╚═╝╚═╝  ╚═══╝ ╚═════╝   ║
║                                                               ║
║              {Colors.ENDC}{Colors.GREEN}AI代码逻辑化工具 - 快速启动{Colors.CYAN}{Colors.BOLD}                  ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
{Colors.ENDC}
"""
    print(banner)
    log_info("=" * 70)
    log_info("Logic Code - AI代码逻辑化工具 快速启动脚本")
    log_info(f"启动时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    log_info(f"日志文件: {log_file_path}")
    log_info("=" * 70)


def print_step(step, total, message, status="info"):
    icons = {"info": f"{Colors.BLUE}[{step}/{total}]{Colors.ENDC}",
             "success": f"{Colors.GREEN}[✓]{Colors.ENDC}",
             "error": f"{Colors.RED}[✗]{Colors.ENDC}",
             "warning": f"{Colors.YELLOW}[!]{Colors.ENDC}"}
    icon = icons.get(status, icons["info"])
    print(f"  {icon} {message}")
    
    if status == "success":
        log_success(message)
    elif status == "error":
        log_error(message)
    elif status == "warning":
        log_warning(message)
    else:
        log_info(message)


def run_command(cmd, cwd=None, capture=True, timeout=30, check=True):
    working_dir = cwd or PROJECT_ROOT
    log_debug(f"执行命令: {cmd}")
    log_debug(f"工作目录: {working_dir}")
    
    try:
        kwargs = {
            "shell": True,
            "cwd": str(working_dir),
            "text": True,
            "timeout": timeout
        }
        if not capture:
            kwargs["stdout"] = subprocess.DEVNULL
            kwargs["stderr"] = subprocess.DEVNULL
        else:
            kwargs["capture_output"] = True

        result = subprocess.run(cmd, **kwargs)
        
        if capture and result.stdout:
            log_debug(f"命令输出: {result.stdout[:500]}")
        if capture and result.stderr:
            log_debug(f"命令错误输出: {result.stderr[:500]}")

        if check and result.returncode != 0:
            error_msg = result.stderr or result.stdout or f"命令执行失败，返回码: {result.returncode}"
            log_error(f"命令执行失败: {cmd}")
            log_error(f"错误信息: {error_msg[:500]}")
            return False, error_msg
        return True, result.stdout if capture else ""
    except subprocess.TimeoutExpired:
        log_error(f"命令超时: {cmd}")
        return False, "Command timed out"
    except Exception as e:
        log_error(f"命令执行异常: {cmd}")
        log_error(f"异常信息: {str(e)}")
        return False, str(e)


def check_command(cmd):
    success, output = run_command(cmd, capture=True, check=False)
    if success and output:
        version = output.strip().split('\n')[0]
        return True, version
    return False, ""


def check_python():
    log_info("检查Python环境...")
    system = platform.system()
    if system == "Windows":
        cmds = ["python --version", "python3 --version"]
    else:
        cmds = ["python3 --version", "python --version"]

    for cmd in cmds:
        success, version = check_command(cmd)
        if success:
            log_success(f"Python 版本: {version}")
            return True, version
    log_error("Python 未安装或不在PATH中")
    return False, ""


def check_node():
    log_info("检查Node.js环境...")
    success, version = check_command("node --version")
    if success:
        log_success(f"Node.js 版本: {version}")
        return True, version
    success, version = check_command("node.exe --version")
    if success:
        log_success(f"Node.js 版本: {version}")
        return True, version
    log_error("Node.js 未安装或不在PATH中")
    return False, ""


def check_npm():
    log_info("检查npm环境...")
    success, version = check_command("npm --version")
    if success:
        log_success(f"npm 版本: {version}")
        return True, version
    log_error("npm 未安装或不在PATH中")
    return False, ""


def check_pip():
    log_info("检查pip环境...")
    success, version = check_command("pip --version")
    if success:
        log_success(f"pip 版本: {version}")
        return True, version
    success, version = check_command("pip3 --version")
    if success:
        log_success(f"pip 版本: {version}")
        return True, version
    log_error("pip 未安装或不在PATH中")
    return False, ""


def check_pyinstaller():
    success, _ = run_command("pyinstaller --version", check=False)
    return success


def get_python_path():
    system = platform.system()
    if system == "Windows":
        return "python"
    return "python3"


def check_environment():
    print(f"\n{Colors.BOLD}🔍 检查环境...{Colors.ENDC}\n")
    log_info("开始环境检查...")

    checks = [
        ("Node.js", check_node),
        ("npm", check_npm),
        ("Python", check_python),
        ("pip", check_pip),
    ]

    results = []
    for name, check_func in checks:
        success, version = check_func()
        if success:
            print_step(0, 0, f"{name}: {version}", "success")
            results.append(True)
        else:
            print_step(0, 0, f"{name}: 未安装", "error")
            results.append(False)

    print()
    if not all(results):
        log_error("环境检查失败，缺少必要依赖")
        print(f"{Colors.RED}❌ 环境检查失败，请先安装缺失的依赖{Colors.ENDC}")
        print(f"\n{Colors.YELLOW}请访问以下链接安装:{Colors.ENDC}")
        print("  Node.js: https://nodejs.org/")
        print("  Python: https://www.python.org/")
        return False

    log_success("环境检查通过")
    return True


def install_npm_dependencies(cwd, package="package.json"):
    json_path = Path(cwd) / package
    if not json_path.exists():
        log_debug(f"package.json 不存在: {json_path}")
        return True

    node_modules = Path(cwd) / "node_modules"
    if node_modules.exists():
        log_info(f"npm依赖已存在: {node_modules}")
        return True

    log_info(f"开始安装npm依赖: {cwd}")
    print_step(0, 0, f"安装 npm 依赖...", "info")
    success, output = run_command("npm install", cwd=cwd, timeout=300)
    if success:
        log_success("npm依赖安装成功")
        print_step(0, 0, f"npm 依赖安装完成", "success")
        return True
    else:
        log_error(f"npm依赖安装失败: {output[:500]}")
        print_step(0, 0, f"npm 依赖安装失败: {output[:200]}", "error")
        return False


def install_pip_dependencies(cwd, requirements="requirements.txt"):
    req_path = Path(cwd) / requirements
    if not req_path.exists():
        log_debug(f"requirements.txt 不存在: {req_path}")
        return True

    log_info(f"开始安装Python依赖: {cwd}")
    print_step(0, 0, f"安装 Python 依赖...", "info")
    python_cmd = get_python_path()
    success, output = run_command(f"{python_cmd} -m pip install -r {requirements}", cwd=cwd, timeout=300)
    if success:
        log_success("Python依赖安装成功")
        print_step(0, 0, f"Python 依赖安装完成", "success")
        return True
    else:
        log_error(f"Python依赖安装失败: {output[:500]}")
        print_step(0, 0, f"Python 依赖安装失败: {output[:200]}", "error")
        return False


def check_backend_dependencies():
    backend_dir = PROJECT_ROOT / "backend"
    log_info(f"检查后端依赖: {backend_dir}")
    success, _ = run_command(f"{get_python_path()} -c \"import uvicorn; import fastapi; import httpx\"",
                              cwd=backend_dir, check=False)
    if success:
        log_success("后端依赖检查通过")
    else:
        log_warning("后端依赖缺失，需要安装")
    return success


def check_frontend_dependencies():
    frontend_dir = PROJECT_ROOT / "frontend"
    node_modules = frontend_dir / "node_modules"
    exists = node_modules.exists()
    if exists:
        log_info(f"前端依赖已存在: {node_modules}")
    else:
        log_warning(f"前端依赖缺失: {node_modules}")
    return exists


def check_root_dependencies():
    root_dir = PROJECT_ROOT
    node_modules = root_dir / "node_modules"
    exists = node_modules.exists()
    if exists:
        log_info(f"根目录依赖已存在: {node_modules}")
    else:
        log_warning(f"根目录依赖缺失: {node_modules}")
    return exists


def install_dependencies():
    print(f"\n{Colors.BOLD}📦 安装依赖...{Colors.ENDC}\n")
    log_info("开始安装依赖...")

    project_root = PROJECT_ROOT

    if not check_root_dependencies():
        log_info("安装根目录npm依赖...")
        if not install_npm_dependencies(project_root):
            log_error("根目录npm依赖安装失败")
            return False
        log_success("根目录npm依赖安装成功")

    if not check_frontend_dependencies():
        log_info("安装前端npm依赖...")
        frontend_dir = project_root / "frontend"
        if not install_npm_dependencies(frontend_dir):
            log_error("前端npm依赖安装失败")
            return False
        log_success("前端npm依赖安装成功")

    if not check_backend_dependencies():
        log_info("安装后端Python依赖...")
        backend_dir = project_root / "backend"
        if not install_pip_dependencies(backend_dir):
            log_error("后端Python依赖安装失败")
            return False
        log_success("后端Python依赖安装成功")

    print()
    log_success("所有依赖安装完成")
    return True


def kill_process_on_port(port):
    log_info(f"检查端口 {port} 是否被占用...")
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
                log_warning(f"端口 {port} 被占用，正在终止进程...")
                for line in result.stdout.strip().split("\n"):
                    parts = line.split()
                    if parts:
                        pid = parts[-1]
                        subprocess.run(f"taskkill /F /PID {pid}", shell=True, capture_output=True)
                        log_info(f"已终止占用端口 {port} 的进程 (PID: {pid})")
                        print_step(0, 0, f"已终止端口 {port} 上的进程 (PID: {pid})", "warning")
            else:
                log_debug(f"端口 {port} 未被占用")
        else:
            result = subprocess.run(
                f"lsof -ti :{port}",
                shell=True,
                capture_output=True,
                text=True
            )
            if result.stdout.strip():
                log_warning(f"端口 {port} 被占用，正在终止进程...")
                for pid in result.stdout.strip().split("\n"):
                    subprocess.run(f"kill -9 {pid}", shell=True, capture_output=True)
                    log_info(f"已终止占用端口 {port} 的进程 (PID: {pid})")
                    print_step(0, 0, f"已终止端口 {port} 上的进程 (PID: {pid})", "warning")
            else:
                log_debug(f"端口 {port} 未被占用")
    except Exception as e:
        log_error(f"终止端口 {port} 进程时发生错误: {str(e)}")


def cleanup_ports():
    print(f"\n{Colors.BOLD}🧹 清理端口...{Colors.ENDC}\n")
    log_info("开始清理端口...")

    ports = [8000, 5173]
    for port in ports:
        kill_process_on_port(port)

    log_success("端口清理完成")


def start_backend():
    print(f"\n{Colors.BOLD}🚀 启动后端服务...{Colors.ENDC}\n")
    log_info("开始启动后端服务...")

    global backend_process
    
    backend_dir = PROJECT_ROOT / "backend"
    python_cmd = get_python_path()
    log_debug(f"后端目录: {backend_dir}")
    log_debug(f"Python命令: {python_cmd}")

    if not backend_dir.exists():
        log_error(f"后端目录不存在: {backend_dir}")
        print_step(0, 0, f"后端目录不存在: {backend_dir}", "error")
        return False

    try:
        if platform.system() == "Windows":
            backend_process = subprocess.Popen(
                f'{python_cmd} -m uvicorn app.main:app --reload --port 8000',
                shell=True,
                cwd=str(backend_dir),
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                creationflags=subprocess.CREATE_NEW_PROCESS_GROUP
            )
        else:
            backend_process = subprocess.Popen(
                f"{python_cmd} -m uvicorn app.main:app --reload --port 8000",
                shell=True,
                cwd=str(backend_dir),
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                preexec_fn=os.setsid
            )
        log_success(f"后端服务启动成功 (PID: {backend_process.pid})")
        print_step(0, 0, "后端服务启动中 (http://localhost:8000/docs)", "success")
        return True
    except Exception as e:
        log_error(f"后端服务启动失败: {str(e)}")
        print_step(0, 0, f"后端服务启动失败: {e}", "error")
        return False


def start_frontend():
    print(f"\n{Colors.BOLD}🚀 启动前端服务...{Colors.ENDC}\n")
    log_info("开始启动前端服务...")

    global frontend_process
    
    project_root = PROJECT_ROOT
    log_debug(f"项目根目录: {project_root}")

    if not (project_root / "frontend").exists():
        log_error(f"前端目录不存在: {project_root / 'frontend'}")
        print_step(0, 0, f"前端目录不存在", "error")
        return False

    try:
        if platform.system() == "Windows":
            frontend_process = subprocess.Popen(
                f"npm run dev",
                shell=True,
                cwd=str(project_root),
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                creationflags=subprocess.CREATE_NEW_PROCESS_GROUP
            )
        else:
            frontend_process = subprocess.Popen(
                "npm run dev",
                shell=True,
                cwd=str(project_root),
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                preexec_fn=os.setsid
            )
        log_success(f"前端服务启动成功 (PID: {frontend_process.pid})")
        print_step(0, 0, "前端服务启动中 (http://localhost:5173)", "success")
        return True
    except Exception as e:
        log_error(f"前端服务启动失败: {str(e)}")
        print_step(0, 0, f"前端服务启动失败: {e}", "error")
        return False


def start_electron():
    print(f"\n{Colors.BOLD}🖥️  启动 Electron 应用...{Colors.ENDC}\n")
    log_info("开始启动Electron应用...")

    project_root = PROJECT_ROOT
    log_debug(f"项目根目录: {project_root}")

    try:
        if platform.system() == "Windows":
            subprocess.Popen(
                f"start cmd /k cd /d {project_root} && electron .",
                shell=True,
                cwd=str(project_root),
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL
            )
        else:
            subprocess.Popen(
                "electron .",
                shell=True,
                cwd=str(project_root),
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                preexec_fn=os.setsid
            )
        log_success("Electron应用启动成功")
        print_step(0, 0, "Electron 应用启动中", "success")
        return True
    except Exception as e:
        log_error(f"Electron应用启动失败: {str(e)}")
        print_step(0, 0, f"Electron 应用启动失败: {e}", "error")
        return False


def wait_for_services():
    print(f"\n{Colors.BOLD}⏳ 等待服务启动...{Colors.ENDC}\n")
    log_info("开始等待服务启动...")

    max_attempts = 30
    for i in range(max_attempts):
        try:
            response = requests.get("http://localhost:8000/api/health", timeout=2)
            if response.status_code == 200:
                log_success("后端服务就绪")
                print_step(0, 0, "后端服务就绪", "success")
                return True
        except requests.exceptions.RequestException as e:
            log_debug(f"后端服务未就绪 (尝试 {i+1}/{max_attempts}): {str(e)}")
        except Exception as e:
            log_debug(f"检查后端服务时发生错误 (尝试 {i+1}/{max_attempts}): {str(e)}")
        
        time.sleep(1)
        if i % 5 == 0:
            log_info(f"等待后端服务... ({i+1}/{max_attempts})")
            print_step(0, 0, f"等待后端服务... ({i+1}/{max_attempts})", "info")

    log_warning("后端服务启动超时")
    print_step(0, 0, "后端服务启动超时", "warning")
    return False


def print_success():
    log_success("所有服务启动完成")
    print(f"""
{Colors.GREEN}{Colors.BOLD}
╔═══════════════════════════════════════════════════════════════╗
║                    🎉 启动成功！                             ║
╠═══════════════════════════════════════════════════════════════╣
║                                                               ║
║   🌐 前端界面:  http://localhost:5173                         ║
║   🔧 后端 API:  http://localhost:8000                         ║
║   📖 API文档:   http://localhost:8000/docs                   ║
║                                                               ║
║   按 Ctrl+C 停止所有服务                                      ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
{Colors.ENDC}
""")


def cleanup():
    log_info("开始停止所有服务...")
    print(f"\n\n{Colors.YELLOW}正在停止所有服务...{Colors.ENDC}")
    
    global backend_process, frontend_process
    
    if backend_process and backend_process.poll() is None:
        log_info(f"终止后端进程 (PID: {backend_process.pid})")
        try:
            if platform.system() == "Windows":
                subprocess.run(f"taskkill /F /T /PID {backend_process.pid}", shell=True, capture_output=True)
            else:
                os.killpg(os.getpgid(backend_process.pid), signal.SIGTERM)
            log_success("后端进程已终止")
        except Exception as e:
            log_error(f"终止后端进程失败: {str(e)}")
        backend_process = None
    
    if frontend_process and frontend_process.poll() is None:
        log_info(f"终止前端进程 (PID: {frontend_process.pid})")
        try:
            if platform.system() == "Windows":
                subprocess.run(f"taskkill /F /T /PID {frontend_process.pid}", shell=True, capture_output=True)
            else:
                os.killpg(os.getpgid(frontend_process.pid), signal.SIGTERM)
            log_success("前端进程已终止")
        except Exception as e:
            log_error(f"终止前端进程失败: {str(e)}")
        frontend_process = None
    
    cleanup_ports()
    
    log_success("所有服务已停止")
    print(f"{Colors.GREEN}所有服务已停止{Colors.ENDC}")


def signal_handler(signum, frame):
    log_info(f"收到信号 {signum}，正在停止服务...")
    print("\n")
    cleanup()
    log_info("脚本已退出")
    sys.exit(0)


def main():
    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)

    print_banner()

    total_steps = 5

    log_info(f"开始执行启动流程，共 {total_steps} 个步骤")

    print_step(1, total_steps, "检查环境", "info")
    if not check_environment():
        input(f"\n{Colors.YELLOW}按回车键退出...{Colors.ENDC}")
        log_info("环境检查失败，退出脚本")
        return

    print_step(2, total_steps, "安装依赖", "info")
    if not install_dependencies():
        input(f"\n{Colors.YELLOW}按回车键退出...{Colors.ENDC}")
        log_info("依赖安装失败，退出脚本")
        return

    print_step(3, total_steps, "清理端口", "info")
    cleanup_ports()

    print_step(4, total_steps, "启动服务", "info")
    if not start_backend():
        input(f"\n{Colors.YELLOW}按回车键退出...{Colors.ENDC}")
        log_info("后端服务启动失败，退出脚本")
        return

    time.sleep(2)
    start_frontend()

    print_step(5, total_steps, "等待就绪", "info")
    wait_for_services()

    print_success()

    log_info("启动流程完成，等待用户操作...")
    try:
        signal.pause()
    except AttributeError:
        input(f"\n{Colors.YELLOW}按回车键退出...{Colors.ENDC}")


if __name__ == "__main__":
    main()