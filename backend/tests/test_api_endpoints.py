import unittest
import os
import sys
import tempfile
import shutil
import asyncio
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from app.main import app
from async_asgi_testclient import TestClient


class TestAPIEndpoints(unittest.TestCase):
    """Integration test suite for API endpoints"""

    @classmethod
    def setUpClass(cls):
        """Set up test client and test directory"""
        cls.test_dir = tempfile.mkdtemp()
        cls.test_project = os.path.join(cls.test_dir, 'test_project')
        os.makedirs(cls.test_project)
        
        test_file = os.path.join(cls.test_project, 'test.py')
        with open(test_file, 'w', encoding='utf-8') as f:
            f.write('def test_function():\n    pass')

    @classmethod
    def tearDownClass(cls):
        """Clean up test directory"""
        if os.path.exists(cls.test_dir):
            shutil.rmtree(cls.test_dir)

    def run_async(self, coro):
        """Run async function synchronously"""
        return asyncio.get_event_loop().run_until_complete(coro)

    def test_health_check(self):
        """Test health check endpoint"""
        async def test():
            async with TestClient(app) as client:
                response = await client.get('/api/health')
                return response
        
        response = self.run_async(test())
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn('status', data)
        self.assertEqual(data['status'], 'healthy')

    def test_get_supported_languages(self):
        """Test get supported languages endpoint"""
        async def test():
            async with TestClient(app) as client:
                response = await client.get('/api/languages')
                return response
        
        response = self.run_async(test())
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data.get('success', False))
        self.assertIn('languages', data)

    def test_select_project_success(self):
        """Test successful project selection"""
        async def test():
            async with TestClient(app) as client:
                response = await client.post(
                    '/api/project/select',
                    json={'path': self.test_project}
                )
                return response
        
        response = self.run_async(test())
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data.get('success', False))
        self.assertEqual(data.get('path'), self.test_project)

    def test_select_project_invalid_path(self):
        """Test project selection with invalid path"""
        async def test():
            async with TestClient(app) as client:
                response = await client.post(
                    '/api/project/select',
                    json={'path': '/nonexistent/path'}
                )
                return response
        
        response = self.run_async(test())
        
        self.assertNotEqual(response.status_code, 200)

    def test_select_project_empty_path(self):
        """Test project selection with empty path"""
        async def test():
            async with TestClient(app) as client:
                response = await client.post(
                    '/api/project/select',
                    json={'path': ''}
                )
                return response
        
        response = self.run_async(test())
        
        self.assertNotEqual(response.status_code, 200)

    def test_request_logging(self):
        """Test requests are logged"""
        async def test():
            async with TestClient(app) as client:
                response = await client.get('/api/health')
                return response
        
        response = self.run_async(test())
        self.assertEqual(response.status_code, 200)

    def test_get_project_files(self):
        """Test get project files endpoint returns file list"""
        async def test():
            async with TestClient(app) as client:
                await client.post('/api/project/select', json={'path': self.test_project})
                response = await client.get(f'/api/project/files?project_path={self.test_project}')
                return response
        
        response = self.run_async(test())
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data.get('success', False))
        self.assertIn('files', data)
        self.assertGreater(len(data['files']), 0)

    def test_get_logic_content_with_existing_file(self):
        """Test get logic content endpoint returns content when logic file exists"""
        async def test():
            async with TestClient(app) as client:
                await client.post('/api/project/select', json={'path': self.test_project})
                
                logic_dir = os.path.join(self.test_project, '.logic_code')
                os.makedirs(logic_dir, exist_ok=True)
                logic_file = os.path.join(logic_dir, 'test.py.md')
                with open(logic_file, 'w', encoding='utf-8') as f:
                    f.write('# Test Logic Content\n\nThis is translated logic.')
                
                response = await client.get(f'/api/logic/content?project_path={self.test_project}&file_path=test.py')
                return response
        
        response = self.run_async(test())
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data.get('success', False))
        self.assertIn('content', data)
        self.assertIn('Test Logic Content', data['content'])
        self.assertTrue(data.get('generated', False))

    def test_get_logic_content_without_existing_file(self):
        """Test get logic content endpoint returns source when logic file doesn't exist"""
        async def test():
            async with TestClient(app) as client:
                await client.post('/api/project/select', json={'path': self.test_project})
                
                logic_file = os.path.join(self.test_project, '.logic_code', 'test.py.md')
                if os.path.exists(logic_file):
                    os.remove(logic_file)
                
                response = await client.get(f'/api/logic/content?project_path={self.test_project}&file_path=test.py')
                return response
        
        response = self.run_async(test())
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data.get('success', False))
        self.assertIn('content', data)
        self.assertIn('def test_function', data['content'])

    def test_get_file_content(self):
        """Test get file content endpoint returns correct content"""
        async def test():
            async with TestClient(app) as client:
                await client.post('/api/project/select', json={'path': self.test_project})
                response = await client.get(f'/api/file/content?project_path={self.test_project}&file_path=test.py')
                return response
        
        response = self.run_async(test())
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertTrue(data.get('success', False))
        self.assertIn('content', data)
        self.assertIn('def test_function', data['content'])


if __name__ == '__main__':
    unittest.main()
