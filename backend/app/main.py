import os
import asyncio
import logging
from fastapi import FastAPI, HTTPException, BackgroundTasks, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, List, Optional, Any
from pathlib import Path
from config.settings import settings
from utils.file_utils import FileUtils
from utils.model_manager import ModelManager, ModelConfig
from utils.memory_module import MemoryModule
from utils.skill_loader import SkillLoader
from utils.mcp_manager import MCPManager
from utils.logger import setup_logger, log_startup_info

project_root = Path(__file__).parent.parent.parent
log_dir = project_root / 'logs'
logger = setup_logger('logic_code_backend', log_dir)

if os.environ.get('UVICORN_WORKER_ID') is None:
    log_startup_info(logger, 'Logic Code Backend')

app = FastAPI(
    title="Logic Code API", 
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

@app.middleware("http")
async def log_requests(request: Request, call_next):
    logger.info(f"{request.method} {request.url.path}")
    response = await call_next(request)
    return response

file_utils = FileUtils(settings.ALLOWED_EXTENSIONS)
model_manager = ModelManager()

active_projects: Dict[str, Dict] = {}

class ProjectInfo(BaseModel):
    path: str

class FileContent(BaseModel):
    path: str
    content: str

class ModelConfigRequest(BaseModel):
    name: str
    api_key: str
    base_url: str
    model_name: str
    max_tokens: Optional[int] = 4096
    temperature: Optional[float] = 0.7
    timeout: Optional[int] = 60

class TranslationRequest(BaseModel):
    code: str
    language: Optional[str] = "zh"
    model_name: Optional[str] = "default"
    project_path: Optional[str] = ""

class ChatRequest(BaseModel):
    message: str
    project_path: str
    model_name: Optional[str] = "default"

class SkillExecutionRequest(BaseModel):
    skill_id: str
    action: str
    params: Optional[Dict[str, Any]] = {}

@app.on_event("startup")
async def startup_event():
    logger.info("Logic Code API starting up...")
    logger.info(f"Supported languages: {settings.SUPPORTED_LANGUAGES}")
    logger.info(f"Allowed extensions: {len(settings.ALLOWED_EXTENSIONS)} file types")

@app.post("/api/project/select")
async def select_project(project: ProjectInfo):
    path = project.path
    
    if not path or not path.strip():
        logger.error(f"Empty path provided")
        raise HTTPException(status_code=400, detail="请提供有效的项目路径")
    
    path = path.strip()
    
    logger.info(f"Attempting to select project: {path}")
    
    if not os.path.exists(path):
        logger.error(f"Path does not exist: {path}")
        raise HTTPException(status_code=400, detail=f"❌ 路径不存在: {path}\n请确认目录路径是否正确，或尝试重新选择目录")
    
    if not os.path.isdir(path):
        logger.error(f"Path is not a directory: {path}")
        raise HTTPException(status_code=400, detail=f"❌ 路径不是目录: {path}\n请选择一个有效的文件夹，而不是文件")
    
    if not os.access(path, os.R_OK):
        logger.error(f"No read permission for path: {path}")
        raise HTTPException(status_code=403, detail=f"🔒 没有读取权限: {path}\n请尝试以管理员身份运行程序，或检查目录权限设置")
    
    try:
        logger.info(f"Selecting project: {path}")
        
        logic_dir = os.path.join(path, settings.LOGIC_CODE_DIR)
        logger.debug(f"Creating directory structure in: {logic_dir}")
        file_utils.create_directory_structure(path, logic_dir)
        
        logger.debug(f"Initializing MemoryModule for: {path}")
        memory = MemoryModule(path)
        integrity = memory.check_integrity()
        logger.debug(f"Memory integrity check: {integrity}")
        
        integrity_for_response = {
            'is_complete': integrity['is_complete'],
            'missing_files': integrity.get('missing_files', []),
            'incomplete_files': integrity.get('incomplete_files', []),
            'project_path': integrity.get('project_path', path)
        }
        
        if not integrity['is_complete']:
            logger.info(f"Repairing incomplete memory structure for {path}")
            memory.repair()
        
        logger.debug(f"Scanning project files in: {path}")
        all_files = file_utils.get_all_files(path)
        logger.info(f"Found {len(all_files)} files in project")
        
        logger.debug(f"Initializing SkillLoader for: {path}")
        skill_loader = SkillLoader(path)
        
        mcp_manager = None
        mcp_init_error = None
        try:
            logger.debug(f"Initializing MCPManager for: {path}")
            mcp_manager = MCPManager(path)
            logger.debug("MCPManager initialized successfully")
        except PermissionError as e:
            mcp_init_error = str(e)
            logger.warning(f"Could not initialize MCP manager due to permission issue: {mcp_init_error}")
            logger.warning("Project selection will continue without MCP functionality")
        except Exception as e:
            mcp_init_error = str(e)
            logger.warning(f"Could not initialize MCP manager: {mcp_init_error}")
            logger.warning("Project selection will continue without MCP functionality")
        
        project_info = {
            'path': path,
            'memory': memory,
            'skills': skill_loader,
            'mcp': mcp_manager
        }
        
        if mcp_manager is None:
            del project_info['mcp']
        
        active_projects[path] = project_info
        
        logger.debug("Starting new memory session")
        try:
            memory.start_new_session()
        except RuntimeError as e:
            if "Permission denied" in str(e):
                logger.warning(f"Could not start new memory session due to permission issue: {e}")
                logger.warning("Project selection will continue without memory session")
            else:
                raise
        except Exception as e:
            logger.warning(f"Could not start new memory session: {e}")
            logger.warning("Project selection will continue without memory session")
        
        mcp_tools_count = len(mcp_manager.list_tools()) if mcp_manager else 0
        
        logger.info(f"Project selected successfully: {path}, files: {len(all_files)}")
        
        try:
            skills_count = len(skill_loader.list_skills()) if hasattr(skill_loader, 'list_skills') else 0
        except Exception as e:
            logger.warning(f"Error getting skills count: {e}")
            skills_count = 0
        
        response = {
            "success": True, 
            "message": "项目已成功打开", 
            "path": path, 
            "file_count": len(all_files),
            "memory_integrity": integrity_for_response,
            "skills_available": skills_count,
            "mcp_tools": mcp_tools_count
        }
        
        if mcp_init_error:
            response["warning"] = f"MCP功能不可用: {mcp_init_error}"
        
        import json
        try:
            json.dumps(response)
            logger.info("Response JSON serialization test passed")
        except Exception as e:
            logger.error(f"Response JSON serialization failed: {e}")
            for key, value in response.items():
                try:
                    json.dumps({key: value})
                    logger.debug(f"Field '{key}' serialization OK")
                except Exception as field_error:
                    logger.error(f"Field '{key}' serialization failed: {field_error}")
                    response[key] = str(value)
        
        return response
    except PermissionError as e:
        error_path = str(e).split("'")[1] if "'" in str(e) else "unknown"
        logger.error(f"Permission error selecting project: {str(e)}")
        if 'mcp' in str(e).lower() or 'config' in str(e).lower():
            raise HTTPException(
                status_code=403, 
                detail=f"权限错误: 无法访问配置文件 {error_path}\n\n"
                       f"可能原因：\n"
                       f"• 文件正被其他程序使用\n"
                       f"• 权限设置不足\n"
                       f"• 防病毒软件阻止了访问\n\n"
                       f"解决方案：\n"
                       f"• 关闭可能正在使用该文件的程序（如 IDE）\n"
                       f"• 以管理员身份运行应用程序\n"
                       f"• 检查目录权限设置"
            )
        raise HTTPException(status_code=403, detail=f"权限错误: {str(e)}")
    except OSError as e:
        logger.error(f"OS error selecting project: {str(e)}")
        raise HTTPException(status_code=500, detail=f"系统错误: {str(e)}")
    except Exception as e:
        import traceback
        import sys
        
        logger.error(f"Error selecting project: {str(e)}")
        logger.error(f"Error type: {type(e).__name__}")
        
        exc_type = type(e)
        exc_args = e.args if hasattr(e, 'args') else []
        
        safe_error_msg = str(e)
        if exc_args:
            for arg in exc_args:
                if callable(arg):
                    safe_error_msg = safe_error_msg.replace(str(arg), '<function>')
        
        logger.error(f"Traceback: {traceback.format_exc()}")
        
        safe_traceback = traceback.format_exc()
        for line in safe_traceback.split('\n'):
            if 'method' in line.lower() or 'function' in line.lower():
                logger.error(f"Potentially problematic line: {line}")
        
        raise HTTPException(status_code=500, detail=f"打开项目失败: {safe_error_msg}\n\n详细信息: {type(e).__name__}")

@app.get("/api/project/integrity")
async def check_project_integrity(project_path: str):
    if project_path not in active_projects:
        logger.warning(f"Project not selected: {project_path}")
        raise HTTPException(status_code=400, detail="Project not selected")
    
    try:
        memory = active_projects[project_path]['memory']
        integrity = memory.check_integrity()
        
        logic_dir = os.path.join(project_path, settings.LOGIC_CODE_DIR)
        logic_files = []
        
        if os.path.exists(logic_dir):
            for root, dirs, files in os.walk(logic_dir):
                logic_files.extend([f for f in files if f.endswith('.md')])
        
        return {
            "success": True,
            "integrity": integrity,
            "logic_files_count": len(logic_files),
            "needs_repair": not integrity['is_complete']
        }
    except Exception as e:
        logger.error(f"Error checking integrity: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/project/repair")
async def repair_project(project_path: str):
    if project_path not in active_projects:
        raise HTTPException(status_code=400, detail="Project not selected")
    
    try:
        memory = active_projects[project_path]['memory']
        memory.repair()
        logger.info(f"Project repaired: {project_path}")
        
        return {"success": True, "message": "Project repaired successfully"}
    except Exception as e:
        logger.error(f"Error repairing project: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/project/files")
async def get_project_files(project_path: str):
    if project_path not in active_projects:
        raise HTTPException(status_code=400, detail="Project not selected")
    
    try:
        all_files = file_utils.get_all_files(project_path)
        return {"success": True, "files": list(all_files.keys())}
    except Exception as e:
        logger.error(f"Error getting project files: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/file/content")
async def get_file_content(project_path: str, file_path: str):
    if project_path not in active_projects:
        raise HTTPException(status_code=400, detail="Project not selected")
    
    full_path = os.path.join(project_path, file_path)
    
    if not file_utils.validate_path(project_path, file_path):
        logger.warning(f"Path traversal attempt detected: {file_path}")
        raise HTTPException(status_code=403, detail="Access denied: Invalid path")
    
    if not os.path.isfile(full_path):
        raise HTTPException(status_code=404, detail="File not found")
    
    if not file_utils.check_file_size_limit(full_path):
        raise HTTPException(status_code=413, detail="File too large")
    
    try:
        content = await file_utils.read_file_async(full_path)
        
        memory = active_projects[project_path]['memory']
        memory.add_analyzed_file(file_path)
        
        return {"success": True, "content": content}
    except Exception as e:
        logger.error(f"Error reading file: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/file/save")
async def save_file_content(file: FileContent, project_path: str):
    if project_path not in active_projects:
        raise HTTPException(status_code=400, detail="Project not selected")
    
    if not file_utils.validate_path(project_path, file.path):
        logger.warning(f"Path traversal attempt detected: {file.path}")
        raise HTTPException(status_code=403, detail="Access denied: Invalid path")
    
    full_path = os.path.join(project_path, file.path)
    
    try:
        success = await file_utils.write_file_async(full_path, file.content)
        
        logic_dir = os.path.join(project_path, settings.LOGIC_CODE_DIR)
        logic_path = os.path.join(logic_dir, file.path) + ".md"
        
        os.makedirs(os.path.dirname(logic_path), exist_ok=True)
        
        translated = await model_manager.translate_code(
            file.content, 
            settings.DEFAULT_LANGUAGE,
            project_path=project_path
        )
        await file_utils.write_file_async(logic_path, translated)
        
        memory = active_projects[project_path]['memory']
        memory.update_file_relationship(file.path, f"{file.path}.md")
        memory.add_insight(f"Updated file: {file.path}")
        
        logger.info(f"File saved: {file.path}")
        
        return {"success": success}
    except Exception as e:
        logger.error(f"Error saving file: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/test")
async def test_endpoint():
    print("TEST ENDPOINT CALLED")
    logger.info("Test endpoint called")
    return {"success": True, "message": "Test endpoint works"}

@app.get("/api/logic/content")
async def get_logic_content(project_path: str, file_path: str):
    print(f"LOGIC CONTENT CALLED: {file_path} in {project_path}")
    logger.info(f"Getting logic content for: {file_path} in project: {project_path}")
    
    if project_path not in active_projects:
        logger.error(f"Project not selected: {project_path}")
        raise HTTPException(status_code=400, detail="Project not selected")
    
    source_path = os.path.join(project_path, file_path)
    logger.debug(f"Source path: {source_path}")
    
    if not os.path.isfile(source_path):
        logger.error(f"Source file not found: {source_path}")
        raise HTTPException(status_code=404, detail="File not found")
    
    if not file_utils.check_file_size_limit(source_path):
        logger.error(f"Source file too large: {source_path}")
        raise HTTPException(status_code=413, detail="Source file too large")
    
    try:
        logic_dir = os.path.join(project_path, settings.LOGIC_CODE_DIR)
        logic_path = os.path.join(logic_dir, file_path) + ".md"
        logger.debug(f"Logic path: {logic_path}")
        
        if os.path.exists(logic_path):
            logger.debug(f"Reading logic file from: {logic_path}")
            content = await file_utils.read_file_async(logic_path)
            logger.debug(f"Read {len(content)} characters from logic file")
            return {"success": True, "content": content, "generated": True}
        else:
            logger.debug(f"Logic file not found, generating from source")
            source_content = await file_utils.read_file_async(source_path)
            
            try:
                translated = await model_manager.translate_code(
                    source_content,
                    settings.DEFAULT_LANGUAGE,
                    project_path=project_path
                )
                
                os.makedirs(os.path.dirname(logic_path), exist_ok=True)
                await file_utils.write_file_async(logic_path, translated)
                
                return {"success": True, "content": translated, "generated": True}
            except Exception as translate_error:
                logger.warning(f"Translation failed, returning source content: {translate_error}")
                return {"success": True, "content": source_content, "generated": False, "warning": "翻译服务暂不可用，显示原始代码"}
    except Exception as e:
        logger.error(f"Error reading logic content for {file_path}: {e}")
        raise HTTPException(status_code=500, detail=f"Error reading logic content: {str(e)}")

@app.post("/api/logic/save")
async def save_logic_content(file: FileContent, project_path: str):
    if project_path not in active_projects:
        raise HTTPException(status_code=400, detail="Project not selected")
    
    logic_dir = os.path.join(project_path, settings.LOGIC_CODE_DIR)
    logic_path = os.path.join(logic_dir, file.path)
    
    try:
        success = await file_utils.write_file_async(logic_path, file.content)
        return {"success": success}
    except Exception as e:
        logger.error(f"Error saving logic: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/translate")
async def translate_code(request: TranslationRequest):
    try:
        result = await model_manager.translate_code(
            request.code,
            request.language,
            request.model_name,
            request.project_path
        )
        return {"success": True, "result": result}
    except Exception as e:
        logger.error(f"Error translating code: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/model/add")
async def add_model_config(config: ModelConfigRequest):
    try:
        model_config = ModelConfig(
            api_key=config.api_key,
            base_url=config.base_url,
            model_name=config.model_name,
            max_tokens=config.max_tokens,
            temperature=config.temperature,
            timeout=config.timeout
        )
        model_manager.add_config(config.name, model_config)
        logger.info(f"Model config added: {config.name}")
        return {"success": True, "message": "Model config added"}
    except Exception as e:
        logger.error(f"Error adding model config: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/model/list")
async def list_models():
    try:
        models = model_manager.list_models()
        return {"success": True, "models": models}
    except Exception as e:
        logger.error(f"Error listing models: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/chat")
async def chat_with_model(request: ChatRequest):
    if request.project_path not in active_projects:
        raise HTTPException(status_code=400, detail="Project not selected")
    
    try:
        memory = active_projects[request.project_path]['memory']
        
        memory_context = memory.get_memory_context_for_llm()
        
        system_prompt = f"""你是一个专业的代码分析助手。用户正在分析项目：{request.project_path}

请帮助用户理解代码逻辑、解答问题。对于可能影响项目的敏感操作，请提示用户自行决策。

历史记忆上下文：
{memory_context}
"""
        
        client = await model_manager.get_client(request.model_name)
        config = model_manager.configs[request.model_name]
        
        conversation_history = memory.get_conversation_history(limit=5)
        messages = [{"role": "system", "content": system_prompt}]
        
        for msg in conversation_history:
            messages.append({
                "role": msg['role'],
                "content": msg['content']
            })
        
        messages.append({"role": "user", "content": request.message})
        
        response = await client.chat.completions.create(
            model=config.model_name,
            messages=messages,
            max_tokens=config.max_tokens,
            temperature=config.temperature
        )
        
        response_content = response.choices[0].message.content or ""
        
        memory.add_message_to_session('user', request.message)
        memory.add_message_to_session('assistant', response_content)
        
        logger.info(f"Chat message processed for project: {request.project_path}")
        
        return {"success": True, "response": response_content}
    except Exception as e:
        logger.error(f"Error in chat: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/memory/context")
async def get_memory_context(project_path: str):
    if project_path not in active_projects:
        raise HTTPException(status_code=400, detail="Project not selected")
    
    try:
        memory = active_projects[project_path]['memory']
        context = memory.get_memory_context_for_llm()
        return {"success": True, "context": context}
    except Exception as e:
        logger.error(f"Error getting memory context: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/memory/insight")
async def add_memory_insight(project_path: str, insight: str):
    if project_path not in active_projects:
        raise HTTPException(status_code=400, detail="Project not selected")
    
    try:
        memory = active_projects[project_path]['memory']
        memory.add_insight(insight)
        return {"success": True, "message": "Insight added"}
    except Exception as e:
        logger.error(f"Error adding insight: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/memory/clear")
async def clear_memory(project_path: str):
    if project_path not in active_projects:
        raise HTTPException(status_code=400, detail="Project not selected")
    
    try:
        memory = active_projects[project_path]['memory']
        memory.clear_memory()
        logger.info(f"Memory cleared for project: {project_path}")
        return {"success": True, "message": "Memory cleared"}
    except Exception as e:
        logger.error(f"Error clearing memory: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/skills/list")
async def list_skills(project_path: str):
    if project_path not in active_projects:
        raise HTTPException(status_code=400, detail="Project not selected")
    
    try:
        skills = active_projects[project_path]['skills'].list_skills()
        return {"success": True, "skills": skills}
    except Exception as e:
        logger.error(f"Error listing skills: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/skills/execute")
async def execute_skill(project_path: str, request: SkillExecutionRequest):
    if project_path not in active_projects:
        raise HTTPException(status_code=400, detail="Project not selected")
    
    try:
        result = active_projects[project_path]['skills'].execute_skill(
            request.skill_id,
            request.action,
            **(request.params or {})
        )
        logger.info(f"Skill executed: {request.skill_id}.{request.action}")
        return {"success": True, "result": result}
    except Exception as e:
        logger.error(f"Error executing skill: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/mcp/tools")
async def list_mcp_tools(project_path: str):
    if project_path not in active_projects:
        raise HTTPException(status_code=400, detail="Project not selected")
    
    try:
        if 'mcp' not in active_projects[project_path] or active_projects[project_path]['mcp'] is None:
            return {"success": True, "tools": [], "message": "MCP manager not available due to permission issues"}
        
        tools = active_projects[project_path]['mcp'].list_tools()
        return {"success": True, "tools": tools}
    except Exception as e:
        logger.error(f"Error listing MCP tools: {str(e)}")
        return {"success": False, "tools": [], "error": str(e)}

@app.post("/api/mcp/execute")
async def execute_mcp_tool(project_path: str, tool_name: str, params: Dict[str, Any]):
    if project_path not in active_projects:
        raise HTTPException(status_code=400, detail="Project not selected")
    
    try:
        if 'mcp' not in active_projects[project_path] or active_projects[project_path]['mcp'] is None:
            raise HTTPException(status_code=503, detail="MCP manager not available due to permission issues")
        
        result = active_projects[project_path]['mcp'].execute_tool(tool_name, **params)
        logger.info(f"MCP tool executed: {tool_name}")
        return {"success": True, "result": result}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error executing MCP tool: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/languages")
async def get_supported_languages():
    return {"success": True, "languages": settings.SUPPORTED_LANGUAGES}

@app.post("/api/project/generate-all")
async def generate_all_logic(project_path: str, background_tasks: BackgroundTasks):
    if project_path not in active_projects:
        raise HTTPException(status_code=400, detail="Project not selected")
    
    async def generate_all():
        try:
            all_files = file_utils.get_all_files(project_path)
            logic_dir = os.path.join(project_path, settings.LOGIC_CODE_DIR)
            memory = active_projects[project_path]['memory']
            
            for relative_path, full_path in all_files.items():
                content = await file_utils.read_file_async(full_path)
                translated = await model_manager.translate_code(
                    content,
                    settings.DEFAULT_LANGUAGE,
                    project_path=project_path
                )
                
                logic_file_path = os.path.join(logic_dir, relative_path) + ".md"
                os.makedirs(os.path.dirname(logic_file_path), exist_ok=True)
                await file_utils.write_file_async(logic_file_path, translated)
                
                memory.update_file_relationship(relative_path, f"{relative_path}.md", "generated")
                
                await asyncio.sleep(0.1)
            
            memory.add_insight(f"Generated logic for {len(all_files)} files")
            logger.info(f"Generated logic for {len(all_files)} files in {project_path}")
        except Exception as e:
            logger.error(f"Error generating logic files: {str(e)}")
    
    background_tasks.add_task(generate_all)
    return {"success": True, "message": "Generating logic files in background"}

class ModelConfigRequest(BaseModel):
    name: str
    api_key: str
    base_url: str
    model_name: str
    max_tokens: Optional[int] = 4096
    temperature: Optional[float] = 0.7
    timeout: Optional[int] = 60

SUPPORTED_PROVIDERS = [
    {
        "name": "OpenAI",
        "base_url": "https://api.openai.com/v1",
        "default_model": "gpt-4o-mini",
        "description": "OpenAI官方API"
    },
    {
        "name": "Azure OpenAI",
        "base_url": "https://<your-resource-name>.openai.azure.com/openai/deployments/<deployment-name>/chat/completions?api-version=2024-02-15-preview",
        "default_model": "gpt-4o-mini",
        "description": "Azure OpenAI服务"
    },
    {
        "name": "Anthropic",
        "base_url": "https://api.anthropic.com/v1",
        "default_model": "claude-3-sonnet-20240229",
        "description": "Anthropic Claude API"
    },
    {
        "name": "Gemini",
        "base_url": "https://generativelanguage.googleapis.com/v1",
        "default_model": "gemini-pro",
        "description": "Google Gemini API"
    },
    {
        "name": "Qwen",
        "base_url": "https://api.qwen.chat/v1",
        "default_model": "qwen-max",
        "description": "阿里云通义千问"
    },
    {
        "name": "Moonshot",
        "base_url": "https://api.moonshot.cn/v1",
        "default_model": "moonshot-v1-8k",
        "description": "月之暗面Moonshot"
    },
    {
        "name": "Custom",
        "base_url": "https://your-api-endpoint.com/v1",
        "default_model": "your-model-name",
        "description": "自定义API端点"
    }
]

@app.get("/api/model/providers")
async def get_supported_providers():
    return {"success": True, "providers": SUPPORTED_PROVIDERS}

@app.get("/api/model/configs")
async def list_model_configs():
    try:
        configs = {}
        for name, config in model_manager.configs.items():
            configs[name] = {
                "name": name,
                "base_url": config.base_url,
                "model_name": config.model_name,
                "max_tokens": config.max_tokens,
                "temperature": config.temperature,
                "timeout": config.timeout,
                "has_api_key": len(config.api_key) > 0
            }
        return {"success": True, "configs": configs}
    except Exception as e:
        logger.error(f"Error listing model configs: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/model/config")
async def get_model_config(name: str):
    try:
        if name not in model_manager.configs:
            raise HTTPException(status_code=404, detail=f"Model config '{name}' not found")
        
        config = model_manager.configs[name]
        return {
            "success": True,
            "config": {
                "name": name,
                "api_key": "*" * len(config.api_key) if config.api_key else "",
                "base_url": config.base_url,
                "model_name": config.model_name,
                "max_tokens": config.max_tokens,
                "temperature": config.temperature,
                "timeout": config.timeout
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting model config: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/model/config")
async def save_model_config(request: ModelConfigRequest):
    try:
        config = ModelConfig(
            api_key=request.api_key,
            base_url=request.base_url,
            model_name=request.model_name,
            max_tokens=request.max_tokens,
            temperature=request.temperature,
            timeout=request.timeout
        )
        
        model_manager.add_config(request.name, config)
        logger.info(f"Model config saved: {request.name}")
        
        return {"success": True, "message": f"模型配置 '{request.name}' 已保存"}
    except Exception as e:
        logger.error(f"Error saving model config: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/model/config")
async def delete_model_config(name: str):
    try:
        if name == "default":
            raise HTTPException(status_code=400, detail="不能删除默认配置")
        
        success = model_manager.remove_config(name)
        if not success:
            raise HTTPException(status_code=404, detail=f"Model config '{name}' not found")
        
        logger.info(f"Model config deleted: {name}")
        return {"success": True, "message": f"模型配置 '{name}' 已删除"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting model config: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/model/test")
async def test_model_config(name: str):
    try:
        if name not in model_manager.configs:
            raise HTTPException(status_code=404, detail=f"Model config '{name}' not found")
        
        config = model_manager.configs[name]
        if not config.api_key:
            return {"success": False, "message": "请先配置API密钥"}
        
        try:
            client = await model_manager.get_client(name)
            response = await client.chat.completions.create(
                model=config.model_name,
                messages=[{"role": "user", "content": "Hello, test message"}],
                max_tokens=10
            )
            
            if response.choices[0].message.content:
                return {"success": True, "message": "模型连接测试成功"}
            else:
                return {"success": False, "message": "模型返回空响应"}
        except Exception as e:
            return {"success": False, "message": f"测试失败: {str(e)}"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error testing model config: {str(e)}")
        return {"success": False, "message": f"测试失败: {str(e)}"}

class TerminalRequest(BaseModel):
    command: str
    project_path: str

@app.get("/api/model/check-api-key")
async def check_api_key_configured():
    try:
        for name, config in model_manager.configs.items():
            if config.api_key and len(config.api_key) > 0:
                return {"success": True, "has_api_key": True, "config_name": name}
        
        return {"success": True, "has_api_key": False, "config_name": None}
    except Exception as e:
        logger.error(f"Error checking API key: {str(e)}")
        return {"success": False, "message": str(e)}

@app.post("/api/terminal/execute")
async def execute_command(request: TerminalRequest):
    try:
        import subprocess
        import os
        
        if not request.project_path:
            raise HTTPException(status_code=400, detail="项目路径不能为空")
        
        result = subprocess.run(
            request.command,
            cwd=request.project_path,
            shell=True,
            capture_output=True,
            text=True,
            timeout=60
        )
        
        output = result.stdout
        error = result.stderr
        
        if result.returncode != 0:
            return {"success": False, "message": error.strip() or "命令执行失败"}
        
        return {"success": True, "output": output.strip()}
    
    except subprocess.TimeoutExpired:
        return {"success": False, "message": "命令执行超时"}
    except Exception as e:
        logger.error(f"Error executing command: {str(e)}")
        return {"success": False, "message": str(e)}

@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "version": "2.0.0",
        "active_projects": len(active_projects),
        "models_configured": len(model_manager.list_models())
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
