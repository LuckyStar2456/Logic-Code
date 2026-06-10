import os
import json
import logging
from typing import Dict, List, Optional, Any, Callable
from pydantic import BaseModel

logger = logging.getLogger(__name__)

class MCPResource(BaseModel):
    name: str
    uri: str
    mime_type: Optional[str] = None
    description: Optional[str] = None

class MCPTool(BaseModel):
    name: str
    description: str
    input_schema: Dict[str, Any]
    handler: Optional[Callable] = None

class MCPPrompt(BaseModel):
    name: str
    description: str
    arguments: Optional[List[Dict[str, Any]]] = None

class MCPManager:
    def __init__(self, project_path: str):
        self.project_path = project_path
        self.mcp_dir = os.path.join(project_path, '.logic_code', 'mcp')
        self.config_file = os.path.join(self.mcp_dir, 'config.json')
        self.resources: Dict[str, MCPResource] = {}
        self.tools: Dict[str, MCPTool] = {}
        self.prompts: Dict[str, MCPPrompt] = {}
        
        self.ensure_mcp_structure()
        self.load_config()
        self.register_default_tools()
    
    def ensure_mcp_structure(self):
        try:
            if not os.path.exists(self.mcp_dir):
                os.makedirs(self.mcp_dir, exist_ok=True)
            
            if not os.path.exists(self.config_file):
                self._init_mcp_config()
        except PermissionError as e:
            logger.warning(f"Permission denied creating MCP structure: {self.mcp_dir}. MCP functionality may be limited.")
        except Exception as e:
            logger.error(f"Error creating MCP structure: {e}")
    
    def _init_mcp_config(self):
        try:
            config = {
                'version': '1.0',
                'enabled': True,
                'resources': [],
                'tools': [],
                'prompts': []
            }
            with open(self.config_file, 'w', encoding='utf-8') as f:
                json.dump(config, f, indent=2, ensure_ascii=False)
        except PermissionError as e:
            logger.warning(f"Permission denied initializing MCP config: {self.config_file}. Config file may be in use.")
        except Exception as e:
            logger.error(f"Error initializing MCP config: {e}")
    
    def load_config(self):
        try:
            if not os.path.exists(self.config_file):
                logger.warning(f"Config file does not exist: {self.config_file}")
                return
            
            if not os.access(self.config_file, os.R_OK):
                logger.warning(f"No read permission for config file: {self.config_file}")
                return
            
            with open(self.config_file, 'r', encoding='utf-8') as f:
                config = json.load(f)
                
                self.resources = {
                    r['name']: MCPResource(**r) 
                    for r in config.get('resources', [])
                }
                
                self.tools = {
                    t['name']: MCPTool(**t) 
                    for t in config.get('tools', [])
                }
                
                self.prompts = {
                    p['name']: MCPPrompt(**p) 
                    for p in config.get('prompts', [])
                }
        except PermissionError as e:
            logger.warning(f"Permission denied reading MCP config: {self.config_file}. File may be in use by another process.")
        except Exception as e:
            logger.error(f"Error loading MCP config: {e}")
    
    def save_config(self):
        try:
            if not os.access(self.mcp_dir, os.W_OK):
                logger.warning(f"No write permission for MCP directory: {self.mcp_dir}")
                return
            
            config = {
                'version': '1.0',
                'enabled': True,
                'resources': [r.model_dump() for r in self.resources.values()],
                'tools': [t.model_dump() for t in self.tools.values()],
                'prompts': [p.model_dump() for p in self.prompts.values()]
            }
            
            with open(self.config_file, 'w', encoding='utf-8') as f:
                json.dump(config, f, indent=2, ensure_ascii=False)
        except PermissionError as e:
            logger.warning(f"Permission denied saving MCP config: {self.config_file}. Please check file permissions or close other programs that may be using it.")
        except Exception as e:
            logger.error(f"Error saving MCP config: {e}")
    
    def register_default_tools(self):
        try:
            self.register_tool(
                name='read_file',
                description='Reads content from a file',
                input_schema={
                    'type': 'object',
                    'properties': {
                        'path': {'type': 'string', 'description': 'File path'}
                    },
                    'required': ['path']
                },
                handler=self._read_file_handler
            )
        except Exception as e:
            logger.warning(f"Failed to register default tool 'read_file': {e}")
        
        try:
            self.register_tool(
                name='search_code',
                description='Searches for code patterns in the project',
                input_schema={
                    'type': 'object',
                    'properties': {
                        'pattern': {'type': 'string', 'description': 'Search pattern'},
                        'file_type': {'type': 'string', 'description': 'File type to search'}
                    },
                    'required': ['pattern']
                },
                handler=self._search_code_handler
            )
        except Exception as e:
            logger.warning(f"Failed to register default tool 'search_code': {e}")
        
        try:
            self.register_tool(
                name='list_files',
                description='Lists all files in the project',
                input_schema={
                    'type': 'object',
                    'properties': {
                        'extension': {'type': 'string', 'description': 'Filter by extension'}
                    }
                },
                handler=self._list_files_handler
            )
        except Exception as e:
            logger.warning(f"Failed to register default tool 'list_files': {e}")
    
    def _read_file_handler(self, path: str) -> Dict[str, Any]:
        try:
            full_path = os.path.join(self.project_path, path)
            
            if not full_path.startswith(self.project_path):
                return {'error': 'Access denied: Path outside project directory'}
            
            encodings = ['utf-8', 'gbk', 'gb2312', 'cp1252']
            for encoding in encodings:
                try:
                    with open(full_path, 'r', encoding=encoding) as f:
                        content = f.read()
                    return {
                        'success': True,
                        'path': path,
                        'content': content,
                        'size': os.path.getsize(full_path)
                    }
                except Exception:
                    continue
            
            return {'error': f'Could not read file with supported encodings'}
        except Exception as e:
            return {'error': f'Error reading file: {str(e)}'}
    
    def _search_code_handler(self, pattern: str, file_type: str = None) -> Dict[str, Any]:
        try:
            import re
            matches = []
            
            for root, dirs, files in os.walk(self.project_path):
                if '.logic_code' in root or '.git' in root:
                    continue
                
                for file in files:
                    if file_type and not file.endswith(f'.{file_type}'):
                        continue
                    
                    file_path = os.path.join(root, file)
                    try:
                        with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
                            content = f.read()
                            if re.search(pattern, content):
                                relative_path = os.path.relpath(file_path, self.project_path)
                                matches.append(relative_path)
                    except Exception:
                        continue
            
            return {
                'success': True,
                'pattern': pattern,
                'matches': matches,
                'count': len(matches)
            }
        except Exception as e:
            return {'error': f'Error searching code: {str(e)}'}
    
    def _list_files_handler(self, extension: str = None) -> Dict[str, Any]:
        try:
            files = []
            
            for root, dirs, filenames in os.walk(self.project_path):
                if '.logic_code' in root or '.git' in root:
                    continue
                
                dirs[:] = [d for d in dirs if d not in ['.git', '__pycache__', 'node_modules']]
                
                for file in filenames:
                    if extension and not file.endswith(f'.{extension}'):
                        continue
                    
                    file_path = os.path.join(root, file)
                    relative_path = os.path.relpath(file_path, self.project_path)
                    files.append({
                        'path': relative_path,
                        'size': os.path.getsize(file_path),
                        'name': file
                    })
            
            return {
                'success': True,
                'files': files,
                'count': len(files)
            }
        except Exception as e:
            return {'error': f'Error listing files: {str(e)}'}
    
    def register_resource(self, name: str, uri: str, mime_type: str = None, description: str = None):
        resource = MCPResource(
            name=name,
            uri=uri,
            mime_type=mime_type,
            description=description
        )
        self.resources[name] = resource
        self.save_config()
    
    def register_tool(self, name: str, description: str, input_schema: Dict[str, Any], handler: Callable):
        tool = MCPTool(
            name=name,
            description=description,
            input_schema=input_schema,
            handler=handler
        )
        self.tools[name] = tool
        self.save_config()
    
    def register_prompt(self, name: str, description: str, arguments: List[Dict[str, Any]] = None):
        prompt = MCPPrompt(
            name=name,
            description=description,
            arguments=arguments
        )
        self.prompts[name] = prompt
        self.save_config()
    
    def execute_tool(self, tool_name: str, **kwargs) -> Dict[str, Any]:
        if tool_name not in self.tools:
            return {'error': f'Tool {tool_name} not found'}
        
        tool = self.tools[tool_name]
        
        if not tool.handler:
            return {'error': f'Tool {tool_name} has no handler'}
        
        try:
            return tool.handler(**kwargs)
        except Exception as e:
            return {'error': f'Error executing tool {tool_name}: {str(e)}'}
    
    def list_resources(self) -> List[Dict[str, Any]]:
        return [r.model_dump() for r in self.resources.values()]
    
    def list_tools(self) -> List[Dict[str, Any]]:
        return [
            {
                'name': t.name,
                'description': t.description,
                'input_schema': t.input_schema
            }
            for t in self.tools.values()
        ]
    
    def list_prompts(self) -> List[Dict[str, Any]]:
        return [p.model_dump() for p in self.prompts.values()]
    
    def get_mcp_manifest(self) -> Dict[str, Any]:
        return {
            'protocolVersion': '1.0',
            'capabilities': {
                'resources': self.list_resources(),
                'tools': self.list_tools(),
                'prompts': self.list_prompts()
            },
            'serverInfo': {
                'name': 'Logic Code MCP Server',
                'version': '1.0.0'
            }
        }
