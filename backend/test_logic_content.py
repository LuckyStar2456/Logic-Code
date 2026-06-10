import sys
sys.path.insert(0, 'C:/Users/97554/Desktop/Logic-code/backend')
import asyncio
from fastapi.testclient import TestClient
from app.main import app, active_projects
from utils.memory_module import MemoryModule

client = TestClient(app)

# First select project
select_response = client.post(
    '/api/project/select',
    json={'path': 'C:\\Users\\97554\\Desktop\\XWD_UOMS\\xwd-uoms-web'}
)
print(f'Select project: {select_response.status_code}')
print(f'Select response: {select_response.json()}')

# Test logic content endpoint
response = client.get(
    '/api/logic/content',
    params={
        'project_path': 'C:\\Users\\97554\\Desktop\\XWD_UOMS\\xwd-uoms-web',
        'file_path': 'HELP.md'
    }
)
print(f'Logic content - Status code: {response.status_code}')
print(f'Logic content - Response: {response.text[:2000]}')
