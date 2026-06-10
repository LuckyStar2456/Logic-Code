import time
import functools
from collections import defaultdict
from typing import Callable, Dict, Tuple
from fastapi import Request, HTTPException
import logging

logger = logging.getLogger(__name__)

class RateLimiter:
    def __init__(self, max_requests: int = 100, window_seconds: int = 60):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self.requests: Dict[str, list] = defaultdict(list)
    
    def is_allowed(self, client_id: str) -> Tuple[bool, int]:
        current_time = time.time()
        cutoff_time = current_time - self.window_seconds
        
        if client_id in self.requests:
            self.requests[client_id] = [
                req_time for req_time in self.requests[client_id]
                if req_time > cutoff_time
            ]
        
        if len(self.requests[client_id]) >= self.max_requests:
            remaining_time = int(self.window_seconds - (current_time - self.requests[client_id][0]))
            return False, remaining_time
        
        self.requests[client_id].append(current_time)
        return True, self.window_seconds
    
    def cleanup(self):
        current_time = time.time()
        cutoff_time = current_time - self.window_seconds
        
        for client_id in list(self.requests.keys()):
            self.requests[client_id] = [
                req_time for req_time in self.requests[client_id]
                if req_time > cutoff_time
            ]
            if not self.requests[client_id]:
                del self.requests[client_id]

class RateLimitMiddleware:
    def __init__(self, app, max_requests: int = 100, window_seconds: int = 60):
        self.app = app
        self.limiter = RateLimiter(max_requests, window_seconds)
    
    async def __call__(self, scope, receive, send):
        if scope['type'] != 'http':
            await self.app(scope, receive, send)
            return
        
        await self.app(scope, receive, send)

rate_limiter = RateLimiter(max_requests=100, window_seconds=60)

def rate_limit(max_requests: int = 100, window_seconds: int = 60):
    def decorator(func: Callable):
        @functools.wraps(func)
        async def wrapper(*args, **kwargs):
            request: Request = kwargs.get('request') or (args[0] if args and isinstance(args[0], Request) else None)
            
            if request:
                client_ip = request.client.host if request.client else 'unknown'
                allowed, remaining = rate_limiter.is_allowed(client_ip)
                
                if not allowed:
                    logger.warning(f"Rate limit exceeded for {client_ip}")
                    raise HTTPException(
                        status_code=429,
                        detail="Too many requests. Please try again later."
                    )
            
            return await func(*args, **kwargs)
        return wrapper
    return decorator
