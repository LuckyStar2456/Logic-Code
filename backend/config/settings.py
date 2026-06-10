from pydantic_settings import BaseSettings
from typing import Dict, Optional, List

class Settings(BaseSettings):
    LOGIC_CODE_DIR: str = ".logic_code"
    ALLOWED_EXTENSIONS: List[str] = ["cpp", "py", "java", "json", "txt", "md", "log", "config", "env", "xml", "yaml", "properties", "js", "ts", "tsx", "html", "css", "go", "rs"]
    MAX_FILE_SIZE: int = 10 * 1024 * 1024
    DEFAULT_LANGUAGE: str = "zh"
    SUPPORTED_LANGUAGES: List[str] = ["zh", "en", "ja", "ko"]
    
    class Config:
        env_file = ".env"

settings = Settings()