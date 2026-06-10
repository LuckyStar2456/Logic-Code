import logging
import os
from datetime import datetime
from pathlib import Path

def setup_logger(name: str, log_dir: Path):
    """设置日志记录器"""
    log_dir.mkdir(parents=True, exist_ok=True)
    
    logger = logging.getLogger(name)
    logger.setLevel(logging.DEBUG)
    logger.handlers.clear()
    
    # 文件处理器 - 存储所有级别日志（DEBUG及以上）
    file_formatter = logging.Formatter(
        '%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )
    
    # 综合日志文件（包含所有级别）
    all_file = log_dir / f'all_{datetime.now().strftime("%Y%m%d")}.log'
    all_handler = logging.FileHandler(all_file, encoding='utf-8')
    all_handler.setLevel(logging.DEBUG)
    all_handler.setFormatter(file_formatter)
    
    # Error级别日志文件
    error_file = log_dir / f'error_{datetime.now().strftime("%Y%m%d")}.log'
    error_handler = logging.FileHandler(error_file, encoding='utf-8')
    error_handler.setLevel(logging.ERROR)
    error_handler.setFormatter(file_formatter)
    
    # Warning级别日志文件
    warning_file = log_dir / f'warning_{datetime.now().strftime("%Y%m%d")}.log'
    warning_handler = logging.FileHandler(warning_file, encoding='utf-8')
    warning_handler.setLevel(logging.WARNING)
    warning_handler.setFormatter(file_formatter)
    
    # 控制台输出
    console_handler = logging.StreamHandler()
    console_handler.setLevel(logging.INFO)
    console_formatter = logging.Formatter(
        '%(levelname)s: %(message)s'
    )
    console_handler.setFormatter(console_formatter)
    
    logger.addHandler(all_handler)
    logger.addHandler(error_handler)
    logger.addHandler(warning_handler)
    logger.addHandler(console_handler)
    
    return logger

def log_startup_info(logger, name: str):
    """记录启动信息"""
    logger.debug(f"========== {name} 启动 ==========")
    logger.debug(f"启动时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    logger.debug(f"Python版本: {os.sys.version.split()[0]}")
    logger.debug(f"工作目录: {os.getcwd()}")
    logger.debug("==============================")

def log_shutdown_info(logger, name: str):
    """记录关闭信息"""
    logger.debug(f"========== {name} 关闭 ==========")
    logger.debug(f"关闭时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    logger.debug("==============================")