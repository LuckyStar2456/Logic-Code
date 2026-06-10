import unittest
import os
import tempfile
import shutil
import sys
import json
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from utils.memory_module import MemoryModule


class TestMemoryModule(unittest.TestCase):
    """Test suite for MemoryModule class"""

    def setUp(self):
        """Set up test fixtures"""
        self.test_dir = tempfile.mkdtemp()
        self.memory_module = MemoryModule(self.test_dir)

    def tearDown(self):
        """Clean up test fixtures"""
        if os.path.exists(self.test_dir):
            shutil.rmtree(self.test_dir)

    def test_initialization(self):
        """Test MemoryModule initialization"""
        self.assertTrue(os.path.exists(self.memory_module.logic_dir))
        self.assertTrue(os.path.exists(self.memory_module.memory_file))
        self.assertTrue(os.path.exists(self.memory_module.context_file))
        self.assertTrue(os.path.exists(self.memory_module.conversations_file))

    def test_load_memory(self):
        """Test loading memory data"""
        memory = self.memory_module.load_memory()
        
        self.assertIn('version', memory)
        self.assertIn('key_insights', memory)
        self.assertIn('file_relationships', memory)
        self.assertEqual(memory['version'], '1.0')

    def test_save_memory(self):
        """Test saving memory data"""
        test_data = {
            'version': '1.0',
            'project_summary': 'Test project',
            'key_insights': [{'text': 'Test insight', 'timestamp': '2024-01-01'}],
            'file_relationships': {},
            'user_preferences': {'language': 'zh', 'model_name': 'default'}
        }
        
        self.memory_module.save_memory(test_data)
        
        loaded_memory = self.memory_module.load_memory()
        self.assertEqual(loaded_memory['project_summary'], 'Test project')
        self.assertEqual(len(loaded_memory['key_insights']), 1)

    def test_add_insight(self):
        """Test adding insights"""
        self.memory_module.add_insight('Test insight 1')
        self.memory_module.add_insight('Test insight 2')
        
        memory = self.memory_module.load_memory()
        self.assertEqual(len(memory['key_insights']), 2)
        self.assertEqual(memory['key_insights'][0]['text'], 'Test insight 1')

    def test_add_duplicate_insight(self):
        """Test adding duplicate insights is prevented"""
        self.memory_module.add_insight('Duplicate test')
        self.memory_module.add_insight('Duplicate test')
        
        memory = self.memory_module.load_memory()
        self.assertEqual(len(memory['key_insights']), 1)

    def test_update_file_relationship(self):
        """Test updating file relationships"""
        self.memory_module.update_file_relationship('test.py', 'test.py.md')
        self.memory_module.update_file_relationship('test2.py', 'test2.py.md')
        
        memory = self.memory_module.load_memory()
        self.assertEqual(len(memory['file_relationships']), 2)
        self.assertIn('test.py', memory['file_relationships'])

    def test_start_new_session(self):
        """Test starting new conversation session"""
        session_id = self.memory_module.start_new_session()
        
        self.assertIsNotNone(session_id)
        self.assertTrue(session_id.startswith('session_'))
        
        conversations = self.memory_module.load_conversations()
        self.assertEqual(conversations['current_session_id'], session_id)
        self.assertEqual(len(conversations['sessions']), 1)

    def test_add_message_to_session(self):
        """Test adding messages to conversation"""
        self.memory_module.start_new_session()
        self.memory_module.add_message_to_session('user', 'Hello, world!')
        self.memory_module.add_message_to_session('assistant', 'Hi there!')
        
        history = self.memory_module.get_conversation_history()
        self.assertEqual(len(history), 2)
        self.assertEqual(history[0]['role'], 'user')
        self.assertEqual(history[1]['role'], 'assistant')

    def test_get_conversation_history(self):
        """Test getting conversation history with limit"""
        self.memory_module.start_new_session()
        
        for i in range(15):
            self.memory_module.add_message_to_session('user', f'Message {i}')
        
        history = self.memory_module.get_conversation_history(limit=10)
        self.assertEqual(len(history), 10)

    def test_load_context(self):
        """Test loading context data"""
        context = self.memory_module.load_context()
        
        self.assertIn('project_path', context)
        self.assertIn('files_analyzed', context)
        self.assertEqual(context['project_path'], self.test_dir)

    def test_save_context(self):
        """Test saving context data"""
        test_context = {
            'project_path': self.test_dir,
            'files_analyzed': ['test.py', 'test2.py'],
            'logic_files_generated': ['test.py.md']
        }
        
        self.memory_module.save_context(test_context)
        
        loaded_context = self.memory_module.load_context()
        self.assertEqual(len(loaded_context['files_analyzed']), 2)

    def test_add_analyzed_file(self):
        """Test adding analyzed files"""
        self.memory_module.add_analyzed_file('test.py')
        self.memory_module.add_analyzed_file('test2.py')
        self.memory_module.add_analyzed_file('test.py')
        
        context = self.memory_module.load_context()
        self.assertEqual(len(context['files_analyzed']), 2)

    def test_get_memory_context_for_llm(self):
        """Test generating memory context for LLM"""
        self.memory_module.add_insight('Important insight')
        self.memory_module.start_new_session()
        self.memory_module.add_message_to_session('user', 'Test message')
        
        context_str = self.memory_module.get_memory_context_for_llm()
        
        self.assertIn('项目路径:', context_str)
        self.assertIn('关键洞察:', context_str)
        self.assertIn('最近的对话:', context_str)

    def test_check_integrity_complete(self):
        """Test integrity check with complete files"""
        integrity = self.memory_module.check_integrity()
        
        self.assertTrue(integrity['is_complete'])
        self.assertEqual(len(integrity['missing_files']), 0)
        self.assertEqual(len(integrity['incomplete_files']), 0)

    def test_check_integrity_missing_file(self):
        """Test integrity check with missing file"""
        os.remove(self.memory_module.memory_file)
        
        integrity = self.memory_module.check_integrity()
        
        self.assertFalse(integrity['is_complete'])
        self.assertIn(self.memory_module.memory_file, integrity['missing_files'])

    def test_repair(self):
        """Test memory repair functionality"""
        os.remove(self.memory_module.memory_file)
        
        self.memory_module.repair()
        
        self.assertTrue(os.path.exists(self.memory_module.memory_file))
        integrity = self.memory_module.check_integrity()
        self.assertTrue(integrity['is_complete'])

    def test_clear_memory(self):
        """Test clearing memory"""
        self.memory_module.add_insight('Test insight')
        self.memory_module.start_new_session()
        self.memory_module.add_message_to_session('user', 'Test')
        
        self.memory_module.clear_memory()
        
        memory = self.memory_module.load_memory()
        self.assertEqual(len(memory['key_insights']), 0)
        
        conversations = self.memory_module.load_conversations()
        self.assertEqual(len(conversations['sessions']), 0)


if __name__ == '__main__':
    unittest.main()
