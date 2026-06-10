import os
import asyncio
import logging
from typing import Dict, List, Tuple, Optional
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler
from datetime import datetime

logger = logging.getLogger(__name__)

class FileChangeHandler(FileSystemEventHandler):
    def __init__(self, callback):
        self.callback = callback
    
    def on_modified(self, event):
        if not event.is_directory:
            asyncio.create_task(self.callback(event.src_path))

class FileUtils:
    def __init__(self, allowed_extensions: List[str]):
        self.allowed_extensions = allowed_extensions
        self.observers: Dict[str, Observer] = {}
        self.change_callbacks: Dict[str, callable] = {}
    
    def validate_path(self, project_path: str, file_path: str) -> bool:
        """
        验证文件路径是否在项目目录内，防止路径遍历攻击
        """
        try:
            full_path = os.path.abspath(os.path.join(project_path, file_path))
            project_abspath = os.path.abspath(project_path)
            return full_path.startswith(project_abspath)
        except Exception:
            return False
    
    def is_valid_file(self, path: str) -> bool:
        if not os.path.isfile(path):
            return False
        ext = path.split('.')[-1].lower()
        return ext in self.allowed_extensions
    
    def read_file(self, file_path: str) -> str:
        encodings = ["utf-8", "gbk", "gb2312", "cp1252", "utf-16"]
        for encoding in encodings:
            try:
                with open(file_path, "r", encoding=encoding) as f:
                    return f.read()
            except Exception:
                continue
        return f"[Error] {file_path} encoding not supported."
    
    async def read_file_async(self, file_path: str) -> str:
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, self.read_file, file_path)
    
    def write_file(self, file_path: str, content: str) -> bool:
        try:
            with open(file_path, "w", encoding="utf-8") as f:
                f.write(content)
            return True
        except Exception as e:
            logger.error(f"Error writing file {file_path}: {e}")
            raise RuntimeError(f"Failed to write file: {str(e)}") from e
    
    async def write_file_async(self, file_path: str, content: str) -> bool:
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, self.write_file, file_path, content)
    
    def get_all_files(self, root_path: str, exclude_dirs: List[str] = None) -> Dict[str, str]:
        if exclude_dirs is None:
            exclude_dirs = ['.git', '.logic_code', '__pycache__', 'node_modules']
        
        file_dict = {}
        
        def recursive_scan(path: str):
            try:
                for entry in os.listdir(path):
                    full_path = os.path.join(path, entry)
                    
                    if os.path.isdir(full_path):
                        dir_name = os.path.basename(full_path)
                        if dir_name not in exclude_dirs and not dir_name.startswith('.'):
                            recursive_scan(full_path)
                    elif self.is_valid_file(full_path):
                        relative_path = os.path.relpath(full_path, root_path)
                        file_dict[relative_path] = full_path
            except PermissionError:
                pass
        
        recursive_scan(root_path)
        return file_dict
    
    def create_directory_structure(self, source_path: str, target_path: str) -> None:
        try:
            if not os.path.exists(target_path):
                os.makedirs(target_path)
            
            if not os.path.exists(source_path):
                logger.error(f"Source path does not exist: {source_path}")
                return
            
            if not os.access(source_path, os.R_OK):
                logger.error(f"No read permission for source path: {source_path}")
                return
            
            for entry in os.listdir(source_path):
                full_source = os.path.join(source_path, entry)
                full_target = os.path.join(target_path, entry)
                
                if os.path.isdir(full_source):
                    dir_name = os.path.basename(full_source)
                    if dir_name not in ['.git', '.logic_code', '__pycache__', 'node_modules'] and not dir_name.startswith('.'):
                        self.create_directory_structure(full_source, full_target)
        except PermissionError as e:
            logger.error(f"Permission denied when accessing directory: {str(e)}")
            raise
        except OSError as e:
            logger.error(f"OS error when creating directory structure: {str(e)}")
            raise
        except Exception as e:
            logger.error(f"Unexpected error creating directory structure: {str(e)}")
            raise
    
    def start_file_watcher(self, directory: str, callback) -> None:
        if directory in self.observers:
            self.stop_file_watcher(directory)
        
        event_handler = FileChangeHandler(callback)
        observer = Observer()
        observer.schedule(event_handler, directory, recursive=True)
        observer.start()
        
        self.observers[directory] = observer
        self.change_callbacks[directory] = callback
    
    def stop_file_watcher(self, directory: str) -> None:
        if directory in self.observers:
            self.observers[directory].stop()
            self.observers[directory].join()
            del self.observers[directory]
            del self.change_callbacks[directory]
    
    def cleanup_observers(self) -> None:
        for observer in self.observers.values():
            observer.stop()
            observer.join()
        self.observers.clear()
        self.change_callbacks.clear()
    
    def get_file_size(self, file_path: str) -> int:
        """获取文件大小（字节）"""
        try:
            return os.path.getsize(file_path)
        except Exception:
            return 0
    
    def check_file_size_limit(self, file_path: str, max_size: int = 10 * 1024 * 1024) -> bool:
        """检查文件大小是否超过限制（默认10MB）"""
        return self.get_file_size(file_path) <= max_size
