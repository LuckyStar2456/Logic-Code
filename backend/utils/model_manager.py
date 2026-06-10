import os
import json
import logging
from typing import Dict, Optional, Any, List
from openai import AsyncOpenAI
from openai.types.chat import ChatCompletion
import httpx

logger = logging.getLogger(__name__)

class ModelConfig:
    def __init__(
        self,
        api_key: str,
        base_url: str,
        model_name: str,
        max_tokens: int = 4096,
        temperature: float = 0.7,
        timeout: int = 60
    ):
        self.api_key = api_key
        self.base_url = base_url
        self.model_name = model_name
        self.max_tokens = max_tokens
        self.temperature = temperature
        self.timeout = timeout

class ModelManager:
    def __init__(self):
        self.configs: Dict[str, ModelConfig] = {}
        self.clients: Dict[str, AsyncOpenAI] = {}
        self.load_configs()
    
    def load_configs(self) -> None:
        config_path = os.path.join(os.path.dirname(__file__), '..', 'config', 'models.json')
        try:
            with open(config_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
                for name, config in data.items():
                    self.configs[name] = ModelConfig(**config)
        except FileNotFoundError:
            self.configs['default'] = ModelConfig(
                api_key="",
                base_url="https://api.openai.com/v1",
                model_name="gpt-4o-mini"
            )
    
    def save_configs(self) -> None:
        config_path = os.path.join(os.path.dirname(__file__), '..', 'config', 'models.json')
        try:
            os.makedirs(os.path.dirname(config_path), exist_ok=True)
            with open(config_path, 'w', encoding='utf-8') as f:
                data = {name: config.__dict__ for name, config in self.configs.items()}
                json.dump(data, f, indent=2)
        except Exception as e:
            logger.error(f"Error saving configs: {e}")
            raise RuntimeError(f"Failed to save model configurations: {str(e)}") from e
    
    def add_config(self, name: str, config: ModelConfig) -> None:
        self.configs[name] = config
        if name in self.clients:
            del self.clients[name]
        self.save_configs()
    
    def remove_config(self, name: str) -> bool:
        if name in self.configs:
            del self.configs[name]
            if name in self.clients:
                del self.clients[name]
            self.save_configs()
            return True
        return False
    
    async def get_client(self, config_name: str = 'default') -> AsyncOpenAI:
        if config_name not in self.configs:
            raise ValueError(f"Model config '{config_name}' not found")
        
        if config_name not in self.clients:
            config = self.configs[config_name]
            
            http_client = httpx.AsyncClient(
                timeout=config.timeout,
                follow_redirects=True,
                trust_env=False
            )
            
            self.clients[config_name] = AsyncOpenAI(
                api_key=config.api_key,
                base_url=config.base_url,
                http_client=http_client
            )
        
        return self.clients[config_name]
    
    async def translate_code(
        self,
        code: str,
        target_language: str = 'zh',
        model_name: str = 'default',
        project_path: str = ''
    ) -> str:
        client = await self.get_client(model_name)
        config = self.configs[model_name]
        
        system_prompt = self._build_system_prompt(target_language)
        user_prompt = self._build_user_prompt(code, project_path)
        
        try:
            response: ChatCompletion = await client.chat.completions.create(
                model=config.model_name,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                max_tokens=config.max_tokens,
                temperature=config.temperature
            )
            
            content = response.choices[0].message.content
            if not content:
                logger.warning("Received empty response from model")
                return f"[Warning] Model returned empty response for code translation"
            return content
        except Exception as e:
            logger.error(f"Error translating code: {e}")
            return f"[Error] Failed to translate code: {str(e)}"
    
    def _build_system_prompt(self, language: str) -> str:
        lang_prompts = {
            'zh': """你是一个专业的代码逻辑识别转换助手，能准确将代码转换为中文逻辑块。

要求：
1. 如果遇到用户自命名方法，分析其实际功能和作用
2. 按照对用户方法理解，以"规范代码解释""实际作用解释"两个维度输出方法逻辑文本
3. 按照用户方法中变量实际作用，以"规范命名解释""实际作用解释"两个维度输出变量逻辑文本
4. 如遇注释文本，在不影响上下文的情况下可参考后选择忽略
5. 不可仅根据用户命名理解判断代码作用
6. 不可完全根据用户注释解释代码
7. 如遇代码异常情况，以"Warning"和"Error"两种级别注释输出在相应代码旁
8. 输出格式清晰，易于阅读，使用 markdown 格式
9. 不要添加额外的解释性文本，直接输出逻辑化结果""",
            'en': """You are a professional code logic analysis assistant that accurately translates code into logical explanations in English.

Requirements:
1. If encountering user-named methods, analyze their actual functionality
2. Output method logic from two dimensions: "formal code explanation" and "actual purpose"
3. Output variable logic from two dimensions: "formal naming explanation" and "actual purpose"
4. Comments can be referenced but ignored if they don't affect context
5. Do not judge code functionality solely based on naming
6. Do not explain code entirely based on comments
7. For code anomalies, output "Warning" and "Error" level comments
8. Output in clear, readable markdown format
9. Do not add extra explanatory text, output logical results directly""",
            'ja': """あなたはプロのコードロジック分析アシスタントです。コードを正確に日本語の論理的な説明に変換できます。

要件：
1. ユーザー定義のメソッドに遭遇した場合、その実際の機能を分析する
2. 「形式的なコード説明」と「実際の目的」の2つの側面からメソッドの論理を出力する
3. 「形式的な命名説明」と「実際の目的」の2つの側面から変数の論理を出力する
4. コメントは参照できますが、文脈に影響しない場合は無視できます
5. 命名だけでコードの機能を判断しないでください
6. コメントだけでコードを説明しないでください
7. コードの異常に対しては、「Warning」と「Error」レベルのコメントを出力します
8. 明確で読みやすいMarkdown形式で出力する
9. 余分な説明テキストを追加しないで、論理的な結果を直接出力してください""",
            'ko': """당신은 전문적인 코드 논리 분석 어시스턴트입니다. 코드를 정확하게 한국어의 논리적 설명으로 변환할 수 있습니다.

요구 사항:
1. 사용자 정의 메서드에 직면하면 실제 기능을 분석하십시오
2. "형식적인 코드 설명"과 "실제 목적"의 두 가지 차원에서 메서드 논리를 출력합니다
3. "형식적인 명명 설명"과 "실제 목적"의 두 가지 차원에서 변수 논리를 출력합니다
4. 주석을 참조할 수 있지만 문맥에 영향을 미치지 않는 경우 무시할 수 있습니다
5. 명명만으로 코드 기능을 판단하지 마십시오
6. 주석만으로 코드를 설명하지 마십시오
7. 코드 이상에 대해 "Warning" 및 "Error" 수준의 주석을 출력합니다
8. 명확하고 읽기 쉬운 마크다운 형식으로 출력합니다
9. 추가 설명 텍스트를 추가하지 말고 논리적 결과를 직접 출력합니다"""
        }
        
        return lang_prompts.get(language, lang_prompts['zh'])
    
    def _build_user_prompt(self, code: str, project_path: str) -> str:
        return f"""请将以下代码转换为逻辑化文本：

```
{code}
```

项目路径（如需要）: {project_path}"""
    
    def list_models(self) -> List[str]:
        return list(self.configs.keys())