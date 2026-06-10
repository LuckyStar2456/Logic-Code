#!/usr/bin/env python3
import argparse
import os
import sys
import json
import requests
import subprocess
import shutil
from pathlib import Path

__version__ = "1.0.0"

API_BASE = "http://localhost:8000"

def print_banner():
    banner = """
╔══════════════════════════════════════════════════════════════╗
║                    Logic Code CLI                           ║
║                    AI代码逻辑化工具                          ║
╚══════════════════════════════════════════════════════════════╝
    """
    print(banner)

def check_backend():
    try:
        response = requests.get(f"{API_BASE}/api/health", timeout=3)
        return response.status_code == 200
    except requests.exceptions.RequestException:
        return False

def start_backend():
    print("🚀 启动后端服务...")
    try:
        backend_dir = os.path.join(os.path.dirname(__file__), "backend")
        subprocess.Popen(
            ["python", "-m", "uvicorn", "app.main:app", "--reload", "--port", "8000"],
            cwd=backend_dir,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            shell=True
        )
        print("✅ 后端服务启动中...")
        import time
        time.sleep(3)
        return True
    except Exception as e:
        print(f"❌ 启动后端服务失败: {e}")
        return False

def select_project(path):
    if not os.path.isdir(path):
        print(f"❌ 路径不是有效目录: {path}")
        return False
    
    try:
        response = requests.post(
            f"{API_BASE}/api/project/select",
            json={"path": path},
            timeout=10
        )
        data = response.json()
        if data.get("success"):
            print(f"✅ 项目已选择: {path}")
            print(f"   文件数量: {data.get('file_count', 0)}")
            return True
        else:
            print(f"❌ 选择项目失败: {data.get('message', '未知错误')}")
            return False
    except Exception as e:
        print(f"❌ 连接后端失败: {e}")
        return False

def analyze_file(file_path):
    if not os.path.isfile(file_path):
        print(f"❌ 文件不存在: {file_path}")
        return
    
    try:
        response = requests.post(
            f"{API_BASE}/api/code/analyze",
            json={"file_path": file_path},
            timeout=30
        )
        data = response.json()
        if data.get("success"):
            print("\n📊 分析结果:")
            print("────────────────────────────────────")
            print(f"文件: {file_path}")
            print(f"语言: {data.get('language', '未知')}")
            print(f"复杂度: {data.get('complexity', '未知')}")
            print("\n📝 逻辑化描述:")
            print("────────────────────────────────────")
            print(data.get("logic_description", "无"))
        else:
            print(f"❌ 分析失败: {data.get('message', '未知错误')}")
    except Exception as e:
        print(f"❌ 分析失败: {e}")

def list_files(path):
    try:
        response = requests.post(
            f"{API_BASE}/api/project/files",
            json={"path": path},
            timeout=10
        )
        data = response.json()
        if data.get("success"):
            print(f"\n📁 项目文件列表 ({len(data.get('files', []))} 个文件):")
            print("────────────────────────────────────")
            for i, file in enumerate(data.get("files", []), 1):
                size = file.get("size", 0)
                size_str = f"{size/1024:.1f} KB" if size > 1024 else f"{size} B"
                print(f"{i:3d}. {file.get('name')} ({size_str})")
        else:
            print(f"❌ 获取文件列表失败: {data.get('message', '未知错误')}")
    except Exception as e:
        print(f"❌ 获取文件列表失败: {e}")

def generate_logic(file_path):
    if not os.path.isfile(file_path):
        print(f"❌ 文件不存在: {file_path}")
        return
    
    try:
        print("⏳ 正在生成逻辑化文本...")
        response = requests.post(
            f"{API_BASE}/api/code/logicize",
            json={"file_path": file_path},
            timeout=60
        )
        data = response.json()
        if data.get("success"):
            print("\n✨ 逻辑化文本已生成:")
            print("────────────────────────────────────")
            print(data.get("logic_text", "无"))
            
            output_path = file_path + ".logic.md"
            with open(output_path, "w", encoding="utf-8") as f:
                f.write(data.get("logic_text", ""))
            print(f"\n📄 已保存到: {output_path}")
        else:
            print(f"❌ 生成失败: {data.get('message', '未知错误')}")
    except Exception as e:
        print(f"❌ 生成失败: {e}")

def run_interactive():
    print("\n🎮 进入交互模式")
    print("输入 'help' 查看命令，'exit' 退出")
    print("────────────────────────────────────")
    
    while True:
        try:
            cmd = input("> ").strip()
            if not cmd:
                continue
            
            if cmd == "exit" or cmd == "quit":
                print("👋 再见!")
                break
            
            elif cmd == "help":
                print("\n可用命令:")
                print("  help          - 显示帮助")
                print("  exit/quit     - 退出")
                print("  analyze <文件> - 分析代码文件")
                print("  logicize <文件> - 生成逻辑化文本")
                print("  files         - 列出项目文件")
                print("  version       - 显示版本")
            
            elif cmd == "version":
                print(f"Logic Code CLI v{__version__}")
            
            elif cmd.startswith("analyze "):
                parts = cmd.split(" ", 1)
                if len(parts) > 1:
                    analyze_file(parts[1])
                else:
                    print("❌ 请指定要分析的文件")
            
            elif cmd.startswith("logicize "):
                parts = cmd.split(" ", 1)
                if len(parts) > 1:
                    generate_logic(parts[1])
                else:
                    print("❌ 请指定要处理的文件")
            
            elif cmd == "files":
                current_dir = os.getcwd()
                list_files(current_dir)
            
            else:
                print(f"❌ 未知命令: {cmd}")
        
        except KeyboardInterrupt:
            print("\n👋 再见!")
            break
        except Exception as e:
            print(f"❌ 错误: {e}")

def main():
    parser = argparse.ArgumentParser(
        prog="logic-code",
        description="Logic Code - AI代码逻辑化工具 CLI",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
示例:
  logic-code --version          # 显示版本
  logic-code analyze app.py     # 分析代码文件
  logic-code logicize main.py   # 生成逻辑化文本
  logic-code run               # 进入交互模式
  logic-code tui               # 启动TUI界面
        """
    )
    
    parser.add_argument(
        "--version",
        action="store_true",
        help="显示版本信息"
    )
    
    parser.add_argument(
        "command",
        nargs="?",
        default=None,
        help="命令: analyze, logicize, run, tui"
    )
    
    parser.add_argument(
        "target",
        nargs="?",
        default=None,
        help="目标文件或路径"
    )
    
    args = parser.parse_args()
    
    if args.version:
        print(f"Logic Code CLI v{__version__}")
        sys.exit(0)
    
    if not args.command:
        parser.print_help()
        sys.exit(0)
    
    current_dir = os.getcwd()
    
    if not check_backend():
        print("⚠️  后端服务未运行，正在启动...")
        if not start_backend():
            print("❌ 无法启动后端服务，请手动启动")
            sys.exit(1)
    
    if not check_backend():
        print("❌ 后端服务启动失败，请检查配置")
        sys.exit(1)
    
    if args.command == "analyze":
        if not args.target:
            print("❌ 请指定要分析的文件")
            sys.exit(1)
        select_project(current_dir)
        analyze_file(args.target)
    
    elif args.command == "logicize":
        if not args.target:
            print("❌ 请指定要处理的文件")
            sys.exit(1)
        select_project(current_dir)
        generate_logic(args.target)
    
    elif args.command == "run":
        select_project(current_dir)
        run_interactive()
    
    elif args.command == "tui":
        select_project(current_dir)
        print("\n🚀 启动 TUI 模式...")
        print("────────────────────────────────────")
        print("已进入项目目录:", current_dir)
        run_interactive()
    
    elif args.command == "files":
        list_files(current_dir)
    
    else:
        print(f"❌ 未知命令: {args.command}")
        parser.print_help()
        sys.exit(1)

if __name__ == "__main__":
    print_banner()
    main()