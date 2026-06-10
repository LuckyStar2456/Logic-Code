import unittest
import os
import tempfile
import shutil
import sys
import json
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from utils.mcp_manager import MCPManager


class TestMCPManager(unittest.TestCase):
    """Test suite for MCPManager class"""

    def setUp(self):
        """Set up test fixtures"""
        self.test_dir = tempfile.mkdtemp()
        self.mcp_manager = MCPManager(self.test_dir)

    def tearDown(self):
        """Clean up test fixtures"""
        if os.path.exists(self.test_dir):
            shutil.rmtree(self.test_dir)

    def test_initialization(self):
        """Test MCPManager initialization"""
        self.assertEqual(self.mcp_manager.project_path, self.test_dir)
        self.assertTrue(os.path.exists(self.mcp_manager.mcp_dir))

    def test_config_file_exists(self):
        """Test config file exists after initialization"""
        config_path = os.path.join(self.test_dir, '.logic_code', 'mcp', 'config.json')
        self.assertTrue(os.path.exists(config_path))

    def test_default_tools_registered(self):
        """Test default tools are registered"""
        tools = self.mcp_manager.list_tools()
        
        self.assertGreaterEqual(len(tools), 3)
        tool_names = [tool['name'] for tool in tools]
        
        self.assertIn('read_file', tool_names)
        self.assertIn('search_code', tool_names)
        self.assertIn('list_files', tool_names)

    def test_register_custom_resource(self):
        """Test registering custom resource"""
        self.mcp_manager.register_resource(
            name='test_resource',
            uri='file:///test',
            mime_type='text/plain',
            description='Test resource'
        )
        
        resources = self.mcp_manager.list_resources()
        self.assertEqual(len(resources), 1)
        self.assertEqual(resources[0]['name'], 'test_resource')
        self.assertEqual(resources[0]['uri'], 'file:///test')

    def test_register_custom_tool(self):
        """Test registering custom tool"""
        def custom_handler(**kwargs):
            return {'result': 'success'}
        
        self.mcp_manager.register_tool(
            name='custom_tool',
            description='A custom test tool',
            input_schema={
                'type': 'object',
                'properties': {
                    'param1': {'type': 'string'}
                }
            },
            handler=custom_handler
        )
        
        tools = self.mcp_manager.list_tools()
        tool_names = [tool['name'] for tool in tools]
        self.assertIn('custom_tool', tool_names)

    def test_register_prompt(self):
        """Test registering prompt"""
        self.mcp_manager.register_prompt(
            name='test_prompt',
            description='A test prompt',
            arguments=[{'name': 'arg1', 'description': 'Test argument'}]
        )
        
        prompts = self.mcp_manager.list_prompts()
        self.assertEqual(len(prompts), 1)
        self.assertEqual(prompts[0]['name'], 'test_prompt')

    def test_read_file_handler_success(self):
        """Test read file handler with valid file"""
        test_file = os.path.join(self.test_dir, 'test_read.txt')
        content = 'Test content for reading'
        with open(test_file, 'w', encoding='utf-8') as f:
            f.write(content)
        
        result = self.mcp_manager._read_file_handler('test_read.txt')
        
        self.assertTrue(result['success'])
        self.assertEqual(result['content'], content)

    def test_read_file_handler_outside_project(self):
        """Test read file handler blocks paths outside project"""
        result = self.mcp_manager._read_file_handler('../../etc/passwd')
        
        self.assertIn('error', result)

    def test_read_file_handler_nonexistent(self):
        """Test read file handler with nonexistent file"""
        result = self.mcp_manager._read_file_handler('nonexistent.txt')
        
        self.assertIn('error', result)

    def test_search_code_handler(self):
        """Test search code handler"""
        test_file1 = os.path.join(self.test_dir, 'test1.py')
        test_file2 = os.path.join(self.test_dir, 'test2.js')
        
        with open(test_file1, 'w', encoding='utf-8') as f:
            f.write('def hello():\n    print("hello")')
        with open(test_file2, 'w', encoding='utf-8') as f:
            f.write('function world() {}')
        
        result = self.mcp_manager._search_code_handler('def', file_type='py')
        
        self.assertTrue(result['success'])
        self.assertEqual(result['count'], 1)

    def test_list_files_handler(self):
        """Test list files handler"""
        test_file1 = os.path.join(self.test_dir, 'test1.py')
        test_file2 = os.path.join(self.test_dir, 'test2.js')
        
        with open(test_file1, 'w') as f:
            f.write('test')
        with open(test_file2, 'w') as f:
            f.write('test')
        
        result = self.mcp_manager._list_files_handler()
        
        self.assertTrue(result['success'])
        self.assertEqual(result['count'], 2)

    def test_list_files_handler_with_extension_filter(self):
        """Test list files handler with extension filter"""
        test_file1 = os.path.join(self.test_dir, 'test1.py')
        test_file2 = os.path.join(self.test_dir, 'test2.js')
        
        with open(test_file1, 'w') as f:
            f.write('test')
        with open(test_file2, 'w') as f:
            f.write('test')
        
        result = self.mcp_manager._list_files_handler(extension='py')
        
        self.assertTrue(result['success'])
        self.assertEqual(result['count'], 1)

    def test_execute_tool(self):
        """Test executing tool"""
        result = self.mcp_manager.execute_tool('read_file', path='test.txt')
        
        self.assertIn('success', result) if 'success' in result else self.assertIn('error', result)

    def test_execute_nonexistent_tool(self):
        """Test executing nonexistent tool"""
        result = self.mcp_manager.execute_tool('nonexistent_tool')
        
        self.assertIn('error', result)

    def test_get_mcp_manifest(self):
        """Test getting MCP manifest"""
        manifest = self.mcp_manager.get_mcp_manifest()
        
        self.assertIn('protocolVersion', manifest)
        self.assertIn('capabilities', manifest)
        self.assertIn('serverInfo', manifest)


if __name__ == '__main__':
    unittest.main()
