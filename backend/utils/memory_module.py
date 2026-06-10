import os
import json
import logging
from typing import List, Dict, Optional, Any
from datetime import datetime
from pydantic import BaseModel

logger = logging.getLogger(__name__)

class ConversationMessage(BaseModel):
    role: str
    content: str
    timestamp: str
    file_context: Optional[str] = None

class ProjectContext(BaseModel):
    project_path: str
    last_modified: str
    file_count: int
    active_file: Optional[str] = None
    preferences: Dict[str, Any] = {}

class MemoryModule:
    def __init__(self, project_path: str):
        self.project_path = project_path
        self.logic_dir = os.path.join(project_path, '.logic_code')
        self.memory_file = os.path.join(self.logic_dir, 'memory.json')
        self.context_file = os.path.join(self.logic_dir, 'context.json')
        self.conversations_file = os.path.join(self.logic_dir, 'conversations.json')
        self.ensure_memory_structure()
    
    def ensure_memory_structure(self):
        if not os.path.exists(self.logic_dir):
            os.makedirs(self.logic_dir, exist_ok=True)
        
        if not os.path.exists(self.memory_file):
            self._init_memory_file()
        
        if not os.path.exists(self.context_file):
            self._init_context_file()
        
        if not os.path.exists(self.conversations_file):
            self._init_conversations_file()
    
    def _init_memory_file(self):
        initial_memory = {
            'version': '1.0',
            'created_at': datetime.now().isoformat(),
            'last_updated': datetime.now().isoformat(),
            'project_summary': '',
            'key_insights': [],
            'file_relationships': {},
            'user_preferences': {
                'language': 'zh',
                'model_name': 'default'
            }
        }
        with open(self.memory_file, 'w', encoding='utf-8') as f:
            json.dump(initial_memory, f, indent=2, ensure_ascii=False)
    
    def _init_context_file(self):
        initial_context = {
            'project_path': self.project_path,
            'initialized_at': datetime.now().isoformat(),
            'last_session': datetime.now().isoformat(),
            'files_analyzed': [],
            'logic_files_generated': []
        }
        with open(self.context_file, 'w', encoding='utf-8') as f:
            json.dump(initial_context, f, indent=2, ensure_ascii=False)
    
    def _init_conversations_file(self):
        initial_conversations = {
            'sessions': [],
            'current_session_id': None
        }
        with open(self.conversations_file, 'w', encoding='utf-8') as f:
            json.dump(initial_conversations, f, indent=2, ensure_ascii=False)
    
    def load_memory(self) -> Dict[str, Any]:
        try:
            with open(self.memory_file, 'r', encoding='utf-8') as f:
                data = json.load(f)
                if not data:
                    raise ValueError("Memory file is empty")
                return data
        except json.JSONDecodeError as e:
            logger.error(f"Error parsing memory JSON: {e}")
            raise ValueError(f"Corrupted memory file: {str(e)}") from e
        except Exception as e:
            logger.error(f"Error loading memory: {e}")
            raise RuntimeError(f"Failed to load memory: {str(e)}") from e
    
    def save_memory(self, memory_data: Dict[str, Any]):
        try:
            memory_data['last_updated'] = datetime.now().isoformat()
            with open(self.memory_file, 'w', encoding='utf-8') as f:
                json.dump(memory_data, f, indent=2, ensure_ascii=False)
        except Exception as e:
            logger.error(f"Error saving memory: {e}")
            raise RuntimeError(f"Failed to save memory: {str(e)}") from e
    
    def add_insight(self, insight: str):
        memory = self.load_memory()
        if 'key_insights' not in memory:
            memory['key_insights'] = []
        
        existing_insights = [item['text'] for item in memory['key_insights']]
        if insight not in existing_insights:
            memory['key_insights'].append({
                'text': insight,
                'timestamp': datetime.now().isoformat()
            })
            self.save_memory(memory)
    
    def update_file_relationship(self, source_file: str, logic_file: str, relationship_type: str = 'generated'):
        memory = self.load_memory()
        if 'file_relationships' not in memory:
            memory['file_relationships'] = {}
        
        if source_file not in memory['file_relationships']:
            memory['file_relationships'][source_file] = []
        
        memory['file_relationships'][source_file].append({
            'logic_file': logic_file,
            'type': relationship_type,
            'timestamp': datetime.now().isoformat()
        })
        self.save_memory(memory)
    
    def load_conversations(self) -> Dict[str, Any]:
        try:
            with open(self.conversations_file, 'r', encoding='utf-8') as f:
                return json.load(f)
        except json.JSONDecodeError as e:
            logger.error(f"Error parsing conversations JSON: {e}")
            raise ValueError(f"Corrupted conversations file: {str(e)}") from e
        except Exception as e:
            logger.error(f"Error loading conversations: {e}")
            raise RuntimeError(f"Failed to load conversations: {str(e)}") from e
    
    def save_conversations(self, conversations_data: Dict[str, Any], max_retries: int = 3):
        for attempt in range(max_retries):
            try:
                with open(self.conversations_file, 'w', encoding='utf-8') as f:
                    json.dump(conversations_data, f, indent=2, ensure_ascii=False)
                return
            except PermissionError as e:
                if attempt < max_retries - 1:
                    logger.warning(f"Permission denied when saving conversations (attempt {attempt + 1}/{max_retries}). Retrying...")
                    import time
                    time.sleep(0.5)
                else:
                    logger.error(f"Failed to save conversations after {max_retries} attempts: {e}")
                    raise RuntimeError(f"Failed to save conversations: {str(e)}") from e
            except Exception as e:
                logger.error(f"Error saving conversations: {e}")
                raise RuntimeError(f"Failed to save conversations: {str(e)}") from e
    
    def start_new_session(self) -> str:
        conversations = self.load_conversations()
        session_id = f"session_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
        
        new_session = {
            'session_id': session_id,
            'started_at': datetime.now().isoformat(),
            'messages': [],
            'files_discussed': []
        }
        
        conversations['sessions'].append(new_session)
        conversations['current_session_id'] = session_id
        self.save_conversations(conversations)
        
        context = self.load_context()
        context['last_session'] = datetime.now().isoformat()
        self.save_context(context)
        
        return session_id
    
    def add_message_to_session(self, role: str, content: str, file_context: Optional[str] = None):
        conversations = self.load_conversations()
        
        if not conversations['current_session_id']:
            self.start_new_session()
            conversations = self.load_conversations()
        
        current_session = None
        for session in conversations['sessions']:
            if session['session_id'] == conversations['current_session_id']:
                current_session = session
                break
        
        if current_session:
            message = {
                'role': role,
                'content': content,
                'timestamp': datetime.now().isoformat(),
                'file_context': file_context
            }
            current_session['messages'].append(message)
            self.save_conversations(conversations)
    
    def get_conversation_history(self, limit: int = 10) -> List[Dict[str, Any]]:
        conversations = self.load_conversations()
        
        if not conversations['current_session_id']:
            return []
        
        for session in conversations['sessions']:
            if session['session_id'] == conversations['current_session_id']:
                messages = session['messages']
                return messages[-limit:] if len(messages) > limit else messages
        
        return []
    
    def load_context(self) -> Dict[str, Any]:
        try:
            with open(self.context_file, 'r', encoding='utf-8') as f:
                data = json.load(f)
                if not data:
                    raise ValueError("Context file is empty")
                return data
        except json.JSONDecodeError as e:
            logger.error(f"Error parsing context JSON: {e}")
            raise ValueError(f"Corrupted context file: {str(e)}") from e
        except Exception as e:
            logger.error(f"Error loading context: {e}")
            raise RuntimeError(f"Failed to load context: {str(e)}") from e
    
    def save_context(self, context_data: Dict[str, Any]):
        try:
            with open(self.context_file, 'w', encoding='utf-8') as f:
                json.dump(context_data, f, indent=2, ensure_ascii=False)
        except Exception as e:
            logger.error(f"Error saving context: {e}")
            raise RuntimeError(f"Failed to save context: {str(e)}") from e
    
    def add_analyzed_file(self, file_path: str):
        context = self.load_context()
        if 'files_analyzed' not in context:
            context['files_analyzed'] = []
        
        if file_path not in context['files_analyzed']:
            context['files_analyzed'].append(file_path)
            self.save_context(context)
    
    def get_memory_context_for_llm(self) -> str:
        memory = self.load_memory()
        conversations = self.load_conversations()
        context = self.load_context()
        
        memory_context = []
        memory_context.append(f"项目路径: {self.project_path}")
        
        if memory.get('project_summary'):
            memory_context.append(f"\n项目摘要:\n{memory['project_summary']}")
        
        if memory.get('key_insights'):
            insights = [f"- {insight['text']}" for insight in memory['key_insights'][-5:]]
            memory_context.append(f"\n关键洞察:\n" + "\n".join(insights))
        
        recent_conversations = self.get_conversation_history(limit=5)
        if recent_conversations:
            conv_text = []
            for msg in recent_conversations:
                conv_text.append(f"[{msg['role']}]: {msg['content'][:100]}...")
            memory_context.append(f"\n最近的对话:\n" + "\n".join(conv_text))
        
        if context.get('files_analyzed'):
            memory_context.append(f"\n已分析的文件数: {len(context['files_analyzed'])}")
        
        return "\n".join(memory_context)
    
    def check_integrity(self) -> Dict[str, Any]:
        missing_files = []
        incomplete_files = []
        
        required_files = [
            self.memory_file,
            self.context_file,
            self.conversations_file
        ]
        
        for file_path in required_files:
            if not os.path.exists(file_path):
                missing_files.append(file_path)
            else:
                try:
                    with open(file_path, 'r', encoding='utf-8') as f:
                        data = json.load(f)
                        if not data or len(data) == 0:
                            incomplete_files.append(file_path)
                except Exception:
                    incomplete_files.append(file_path)
        
        return {
            'is_complete': len(missing_files) == 0 and len(incomplete_files) == 0,
            'missing_files': missing_files,
            'incomplete_files': incomplete_files,
            'project_path': self.project_path
        }
    
    def repair(self):
        integrity = self.check_integrity()
        
        for file_path in integrity['missing_files']:
            try:
                if file_path == self.memory_file:
                    self._init_memory_file()
                elif file_path == self.context_file:
                    self._init_context_file()
                elif file_path == self.conversations_file:
                    self._init_conversations_file()
            except PermissionError as e:
                logger.warning(f"Permission denied when creating {file_path}: {e}")
            except Exception as e:
                logger.warning(f"Error creating {file_path}: {e}")
        
        for file_path in integrity['incomplete_files']:
            try:
                if file_path == self.memory_file:
                    self._init_memory_file()
                elif file_path == self.context_file:
                    self._init_context_file()
                elif file_path == self.conversations_file:
                    self._init_conversations_file()
            except PermissionError as e:
                logger.warning(f"Permission denied when repairing {file_path}: {e}")
            except Exception as e:
                logger.warning(f"Error repairing {file_path}: {e}")
    
    def clear_memory(self):
        if os.path.exists(self.memory_file):
            os.remove(self.memory_file)
        if os.path.exists(self.context_file):
            os.remove(self.context_file)
        if os.path.exists(self.conversations_file):
            os.remove(self.conversations_file)
        
        self._init_memory_file()
        self._init_context_file()
        self._init_conversations_file()
