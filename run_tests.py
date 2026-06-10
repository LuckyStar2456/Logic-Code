#!/usr/bin/env python3
"""
Logic Code 测试运行脚本
支持运行后端和前端的单元测试
"""

import os
import sys
import subprocess
from pathlib import Path

def print_section(title):
    """打印分隔标题"""
    print("\n" + "=" * 80)
    print(f"  {title}")
    print("=" * 80 + "\n")

def run_backend_tests():
    """运行后端测试"""
    print_section("后端测试")
    
    backend_dir = Path(__file__).parent / "backend"
    os.chdir(backend_dir)
    
    try:
        result = subprocess.run(
            [sys.executable, "-m", "pytest", "tests/", "-v", "--tb=short"],
            capture_output=False,
            text=True
        )
        return result.returncode == 0
    except Exception as e:
        print(f"运行后端测试时出错: {e}")
        return False

def run_frontend_tests():
    """运行前端测试"""
    print_section("前端测试")
    
    frontend_dir = Path(__file__).parent / "frontend"
    os.chdir(frontend_dir)
    
    try:
        result = subprocess.run(
            ["npm", "test", "--", "--passWithNoTests", "--coverage"],
            capture_output=False,
            text=True
        )
        return result.returncode == 0
    except Exception as e:
        print(f"运行前端测试时出错: {e}")
        return False

def main():
    """主函数"""
    print("\n" + "=" * 80)
    print("  Logic Code 自动化测试")
    print("=" * 80)
    
    backend_success = run_backend_tests()
    frontend_success = run_frontend_tests()
    
    print_section("测试结果汇总")
    print(f"后端测试: {'✓ 通过' if backend_success else '✗ 失败'}")
    print(f"前端测试: {'✓ 通过' if frontend_success else '✗ 失败'}")
    
    if backend_success and frontend_success:
        print("\n✓ 所有测试通过!")
        sys.exit(0)
    else:
        print("\n✗ 部分测试失败，请查看上述日志")
        sys.exit(1)

if __name__ == "__main__":
    main()
