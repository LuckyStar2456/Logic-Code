import re
import os
from typing import Optional
from fastapi import Request, HTTPException
from pydantic import BaseModel, validator, Field
import logging

logger = logging.getLogger(__name__)

class PathValidator:
    DANGEROUS_PATTERNS = [
        r'\.\.', r'\~', r'\$', r'\|', r';', r'`', r'&', r'\*',
        r'<', r'>', r'!', r'%', r'\[', r'\]', r'\{', r'\}',
        r'\\\\', r'//', r'\r', r'\n', r'\0'
    ]
    
    MAX_PATH_LENGTH = 4096
    
    @classmethod
    def validate(cls, path: str) -> bool:
        if not path or len(path) > cls.MAX_PATH_LENGTH:
            return False
        
        for pattern in cls.DANGEROUS_PATTERNS:
            if re.search(pattern, path):
                return False
        
        return True
    
    @classmethod
    def validate_safe_path(cls, base_path: str, target_path: str) -> bool:
        try:
            base_abs = os.path.abspath(base_path)
            target_abs = os.path.abspath(os.path.join(base_path, target_path))
            
            return target_abs.startswith(base_abs)
        except (ValueError, OSError):
            return False

class CodeValidator:
    MAX_FILE_SIZE = 10 * 1024 * 1024
    MAX_LINES = 100000
    
    @classmethod
    def validate_code(cls, code: str) -> bool:
        if not code or len(code.encode('utf-8')) > cls.MAX_FILE_SIZE:
            return False
        
        lines = code.split('\n')
        if len(lines) > cls.MAX_LINES:
            return False
        
        return True
    
    @classmethod
    def sanitize_code(cls, code: str) -> str:
        code = code.replace('\0', '')
        return code

class MessageValidator:
    MAX_MESSAGE_LENGTH = 10000
    MIN_MESSAGE_LENGTH = 1
    
    @classmethod
    def validate_message(cls, message: str) -> bool:
        if not message:
            return False
        
        if len(message) > cls.MAX_MESSAGE_LENGTH:
            return False
        
        if len(message) < cls.MIN_MESSAGE_LENGTH:
            return False
        
        return True
    
    @classmethod
    def sanitize_message(cls, message: str) -> str:
        message = message.strip()
        message = re.sub(r'[\x00-\x1f\x7f-\x9f]', '', message)
        return message[:cls.MAX_MESSAGE_LENGTH]

class InputValidator:
    @staticmethod
    def validate_project_path(path: str) -> str:
        if not path:
            raise HTTPException(status_code=400, detail="Project path is required")
        
        if not PathValidator.validate(path):
            logger.warning(f"Invalid project path attempted: {path}")
            raise HTTPException(status_code=400, detail="Invalid project path format")
        
        if len(path) > 4096:
            raise HTTPException(status_code=400, detail="Project path too long")
        
        return path.strip()
    
    @staticmethod
    def validate_file_path(path: str, project_path: str) -> str:
        if not path:
            raise HTTPException(status_code=400, detail="File path is required")
        
        if not PathValidator.validate(path):
            logger.warning(f"Invalid file path attempted: {path}")
            raise HTTPException(status_code=400, detail="Invalid file path format")
        
        if not PathValidator.validate_safe_path(project_path, path):
            logger.warning(f"Path traversal attempt detected: {path}")
            raise HTTPException(status_code=403, detail="Access denied: Invalid path")
        
        return path.strip()
    
    @staticmethod
    def validate_code_input(code: str) -> str:
        if not CodeValidator.validate_code(code):
            raise HTTPException(status_code=400, detail="Invalid code input")
        
        return CodeValidator.sanitize_code(code)
    
    @staticmethod
    def validate_message_input(message: str) -> str:
        if not MessageValidator.validate_message(message):
            raise HTTPException(status_code=400, detail="Invalid message input")
        
        return MessageValidator.sanitize_message(message)
    
    @staticmethod
    def validate_json_input(data: dict, schema: type[BaseModel]) -> BaseModel:
        try:
            return schema(**data)
        except Exception as e:
            logger.warning(f"Invalid JSON input: {str(e)}")
            raise HTTPException(status_code=400, detail=f"Invalid input format: {str(e)}")

def validate_input(endpoint: str):
    def decorator(func):
        async def wrapper(*args, **kwargs):
            request: Request = kwargs.get('request')
            
            if request and request.method == 'POST':
                try:
                    body = await request.json()
                    
                    if endpoint == 'chat' and 'message' in body:
                        body['message'] = InputValidator.validate_message_input(body['message'])
                    
                    if endpoint in ['file_content', 'file_save'] and 'path' in body:
                        project_path = request.query_params.get('project_path', '')
                        body['path'] = InputValidator.validate_file_path(body['path'], project_path)
                    
                    if endpoint == 'file_save' and 'content' in body:
                        body['content'] = InputValidator.validate_code_input(body['content'])
                    
                    kwargs['body_data'] = body
                except Exception as e:
                    logger.error(f"Input validation error in {endpoint}: {str(e)}")
                    raise HTTPException(status_code=400, detail="Invalid input")
            
            return await func(*args, **kwargs)
        return wrapper
    return decorator
