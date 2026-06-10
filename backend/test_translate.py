import sys
sys.path.insert(0, 'C:/Users/97554/Desktop/Logic-code/backend')
import asyncio
from utils.model_manager import ModelManager

async def test():
    mm = ModelManager()
    print('Model config:', mm.configs)
    
    try:
        result = await mm.translate_code('print("Hello World")', 'zh')
        print(f'Translation result: {result[:500]}')
    except Exception as e:
        print(f'Translation error: {type(e).__name__}: {e}')

asyncio.run(test())
