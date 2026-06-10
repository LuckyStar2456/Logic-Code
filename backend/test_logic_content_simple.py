import sys
sys.path.insert(0, 'C:/Users/97554/Desktop/Logic-code/backend')

# Test file reading directly
from utils.file_utils import FileUtils
from config.settings import settings

file_utils = FileUtils(settings.ALLOWED_EXTENSIONS)

# Test reading HELP.md
file_path = r'C:\Users\97554\Desktop\XWD_UOMS\xwd-uoms-web\HELP.md'
try:
    content = file_utils.read_file(file_path)
    print(f'Successfully read file: {len(content)} characters')
    print(f'Content preview: {content[:500]}')
except Exception as e:
    print(f'Error reading file: {type(e).__name__}: {e}')

# Test model manager
from utils.model_manager import ModelManager
import asyncio

async def test_translate():
    mm = ModelManager()
    print(f'\nModel configs: {mm.list_models()}')
    
    try:
        result = await mm.translate_code('print("Hello")', 'zh')
        print(f'Translation result: {result[:200]}')
    except Exception as e:
        print(f'Translation error: {type(e).__name__}: {e}')

asyncio.run(test_translate())
