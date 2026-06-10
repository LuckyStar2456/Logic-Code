import os
import json
import importlib.util
import logging
from typing import Dict, List, Optional, Any, Callable
from pydantic import BaseModel

logger = logging.getLogger(__name__)

class SkillInfo(BaseModel):
    name: str
    description: str
    version: str
    author: Optional[str] = None
    category: str
    entry_point: str
    config_schema: Optional[Dict[str, Any]] = {}
    enabled: bool = True

class SkillLoader:
    def __init__(self, project_path: str):
        self.project_path = project_path
        self.skills_dir = os.path.join(project_path, '.logic_code', 'skills')
        self.skills_registry_file = os.path.join(self.skills_dir, 'registry.json')
        self.skills: Dict[str, Any] = {}
        self.enabled_skills: Dict[str, Any] = {}
        
        self.ensure_skills_structure()
        self.load_all_skills()
    
    def ensure_skills_structure(self):
        if not os.path.exists(self.skills_dir):
            os.makedirs(self.skills_dir, exist_ok=True)
        
        if not os.path.exists(self.skills_registry_file):
            self._init_skill_registry()
        
        self._create_default_skills()
    
    def _init_skill_registry(self):
        initial_registry = {
            'version': '1.0',
            'created_at': '',
            'skills': [],
            'enabled_skills': []
        }
        with open(self.skills_registry_file, 'w', encoding='utf-8') as f:
            json.dump(initial_registry, f, indent=2, ensure_ascii=False)
    
    def _create_default_skills(self):
        default_skills = {
            'code_analyzer': {
                'name': 'Code Analyzer',
                'description': 'Analyzes code complexity and patterns',
                'version': '1.0',
                'category': 'analysis',
                'entry_point': 'analyze',
                'enabled': True
            },
            'dependency_checker': {
                'name': 'Dependency Checker',
                'description': 'Checks and validates project dependencies',
                'version': '1.0',
                'category': 'validation',
                'entry_point': 'check',
                'enabled': True
            },
            'documentation_generator': {
                'name': 'Documentation Generator',
                'description': 'Generates documentation for code',
                'version': '1.0',
                'category': 'generation',
                'entry_point': 'generate',
                'enabled': True
            }
        }
        
        for skill_id, skill_config in default_skills.items():
            skill_dir = os.path.join(self.skills_dir, skill_id)
            if not os.path.exists(skill_dir):
                os.makedirs(skill_dir, exist_ok=True)
                
                skill_file = os.path.join(skill_dir, 'skill.json')
                with open(skill_file, 'w', encoding='utf-8') as f:
                    json.dump(skill_config, f, indent=2, ensure_ascii=False)
                
                py_file = os.path.join(skill_dir, '__init__.py')
                with open(py_file, 'w', encoding='utf-8') as f:
                    f.write(self._get_default_skill_code(skill_id))
    
    def _get_default_skill_code(self, skill_id: str) -> str:
        skill_codes = {
            'code_analyzer': '''
def analyze(code: str, context: dict) -> dict:
    """
    Analyzes code complexity and patterns
    """
    lines = code.split('\\n')
    complexity = len([l for l in lines if 'if' in l or 'for' in l or 'while' in l])
    
    return {
        'lines': len(lines),
        'complexity': complexity,
        'suggestions': [
            'Consider breaking down complex functions',
            'Add more comments for complex logic'
        ]
    }
''',
            'dependency_checker': '''
def check(project_path: str, context: dict) -> dict:
    """
    Checks and validates project dependencies
    """
    import os
    
    dependencies = []
    common_files = ['requirements.txt', 'package.json', 'pom.xml', 'go.mod']
    
    for file in common_files:
        if os.path.exists(os.path.join(project_path, file)):
            dependencies.append(file)
    
    return {
        'found': dependencies,
        'missing_recommendations': ['Add dependency management file']
    }
''',
            'documentation_generator': '''
def generate(code: str, context: dict) -> dict:
    """
    Generates documentation for code
    """
    functions = [line for line in code.split('\\n') if 'def ' in line]
    
    docs = []
    for func in functions:
        func_name = func.split('def ')[1].split('(')[0]
        docs.append(f"## {func_name}\\n\\n{func_name} function.\\n")
    
    return {
        'documentation': '\\n'.join(docs),
        'format': 'markdown'
    }
'''
        }
        
        return skill_codes.get(skill_id, '')
    
    def load_all_skills(self):
        try:
            with open(self.skills_registry_file, 'r', encoding='utf-8') as f:
                registry = json.load(f)
            
            for skill_info in registry.get('skills', []):
                skill_id = skill_info.get('name', '')
                if not skill_id:
                    continue
                
                skill_path = os.path.join(self.skills_dir, skill_id)
                skill_module_file = os.path.join(skill_path, '__init__.py')
                
                if os.path.exists(skill_module_file):
                    try:
                        spec = importlib.util.spec_from_file_location(skill_id, skill_module_file)
                        if spec and spec.loader:
                            module = importlib.util.module_from_spec(spec)
                            spec.loader.exec_module(module)
                            
                            self.skills[skill_id] = {
                                'module': module,
                                'info': skill_info,
                                'instance': module
                            }
                            
                            if skill_info.get('enabled', True):
                                self.enabled_skills[skill_id] = self.skills[skill_id]
                    except Exception as e:
                        logger.error(f"Error loading skill {skill_id}: {e}")
        except Exception as e:
            logger.error(f"Error loading skills registry: {e}")
    
    def get_skill(self, skill_id: str) -> Optional[Any]:
        return self.enabled_skills.get(skill_id)
    
    def execute_skill(self, skill_id: str, action: str, **kwargs) -> Optional[Dict[str, Any]]:
        skill = self.get_skill(skill_id)
        
        if not skill:
            return {'error': f'Skill {skill_id} not found or disabled'}
        
        try:
            if hasattr(skill['instance'], action):
                method = getattr(skill['instance'], action)
                if callable(method):
                    result = method(**kwargs)
                    return result
            else:
                return {'error': f'Action {action} not found in skill {skill_id}'}
        except Exception as e:
            return {'error': f'Error executing skill {skill_id}.{action}: {str(e)}'}
    
    def list_skills(self) -> List[Dict[str, Any]]:
        result = []
        for skill_id, skill in self.skills.items():
            info = skill.get('info', {})
            if hasattr(info, 'model_dump'):
                info = info.model_dump()
            result.append({
                'id': skill_id,
                'info': info,
                'enabled': skill_id in self.enabled_skills
            })
        return result
    
    def enable_skill(self, skill_id: str) -> bool:
        if skill_id in self.skills:
            self.skills[skill_id]['info']['enabled'] = True
            self.enabled_skills[skill_id] = self.skills[skill_id]
            self._save_registry()
            return True
        return False
    
    def disable_skill(self, skill_id: str) -> bool:
        if skill_id in self.enabled_skills:
            self.skills[skill_id]['info']['enabled'] = False
            del self.enabled_skills[skill_id]
            self._save_registry()
            return True
        return False
    
    def _save_registry(self):
        registry = {
            'version': '1.0',
            'skills': [skill['info'] for skill in self.skills.values()],
            'enabled_skills': list(self.enabled_skills.keys())
        }
        
        with open(self.skills_registry_file, 'w', encoding='utf-8') as f:
            json.dump(registry, f, indent=2, ensure_ascii=False)
    
    def register_skill(self, skill_id: str, skill_config: Dict[str, Any], skill_code: str):
        skill_dir = os.path.join(self.skills_dir, skill_id)
        if not os.path.exists(skill_dir):
            os.makedirs(skill_dir, exist_ok=True)
        
        skill_file = os.path.join(skill_dir, 'skill.json')
        with open(skill_file, 'w', encoding='utf-8') as f:
            json.dump(skill_config, f, indent=2, ensure_ascii=False)
        
        py_file = os.path.join(skill_dir, '__init__.py')
        with open(py_file, 'w', encoding='utf-8') as f:
            f.write(skill_code)
        
        self.load_all_skills()
    
    def unregister_skill(self, skill_id: str) -> bool:
        if skill_id not in self.skills:
            return False
        
        skill_dir = os.path.join(self.skills_dir, skill_id)
        
        import shutil
        if os.path.exists(skill_dir):
            shutil.rmtree(skill_dir)
        
        if skill_id in self.enabled_skills:
            del self.enabled_skills[skill_id]
        
        del self.skills[skill_id]
        self._save_registry()
        
        return True
