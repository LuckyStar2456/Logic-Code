import unittest
import os
import tempfile
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from utils.file_utils import FileUtils


class TestFileUtils(unittest.TestCase):
    """Test suite for FileUtils class"""

    def setUp(self):
        """Set up test fixtures"""
        self.allowed_extensions = ['py', 'js', 'ts', 'tsx', 'json', 'md']
        self.file_utils = FileUtils(self.allowed_extensions)
        self.test_dir = tempfile.mkdtemp()
        self.test_project_dir = os.path.join(self.test_dir, 'test_project')
        os.makedirs(self.test_project_dir)

    def tearDown(self):
        """Clean up test fixtures"""
        if os.path.exists(self.test_dir):
            shutil.rmtree(self.test_dir)

    def test_validate_path_valid(self):
        """Test path validation with valid paths"""
        valid_path = os.path.join(self.test_project_dir, 'test.py')
        result = self.file_utils.validate_path(self.test_project_dir, 'test.py')
        self.assertTrue(result)

    def test_validate_path_traversal_attempt(self):
        """Test path validation blocks directory traversal"""
        malicious_path = '../../etc/passwd'
        result = self.file_utils.validate_path(self.test_project_dir, malicious_path)
        self.assertFalse(result)

    def test_validate_path_outside_project(self):
        """Test path validation blocks paths outside project"""
        outside_path = '/tmp/outside.py'
        result = self.file_utils.validate_path(self.test_project_dir, outside_path)
        self.assertFalse(result)

    def test_is_valid_file_with_valid_extension(self):
        """Test file validation with valid extension"""
        valid_file = os.path.join(self.test_project_dir, 'test.py')
        with open(valid_file, 'w') as f:
            f.write('print("test")')
        
        result = self.file_utils.is_valid_file(valid_file)
        self.assertTrue(result)

    def test_is_valid_file_with_invalid_extension(self):
        """Test file validation with invalid extension"""
        invalid_file = os.path.join(self.test_project_dir, 'test.exe')
        with open(invalid_file, 'w') as f:
            f.write('test')
        
        result = self.file_utils.is_valid_file(invalid_file)
        self.assertFalse(result)

    def test_read_file_utf8(self):
        """Test reading UTF-8 encoded file"""
        test_file = os.path.join(self.test_project_dir, 'test_utf8.txt')
        content = '你好，世界！Hello World!'
        with open(test_file, 'w', encoding='utf-8') as f:
            f.write(content)
        
        result = self.file_utils.read_file(test_file)
        self.assertEqual(result, content)

    def test_read_file_gbk(self):
        """Test reading GBK encoded file"""
        test_file = os.path.join(self.test_project_dir, 'test_gbk.txt')
        content = '中文测试'
        with open(test_file, 'w', encoding='gbk') as f:
            f.write(content)
        
        result = self.file_utils.read_file(test_file)
        self.assertEqual(result, content)

    def test_write_file(self):
        """Test writing to file"""
        test_file = os.path.join(self.test_project_dir, 'write_test.txt')
        content = 'Test content for writing'
        
        result = self.file_utils.write_file(test_file, content)
        self.assertTrue(result)
        
        with open(test_file, 'r') as f:
            saved_content = f.read()
        self.assertEqual(saved_content, content)

    def test_get_all_files(self):
        """Test getting all files recursively"""
        sub_dir = os.path.join(self.test_project_dir, 'subdir')
        os.makedirs(sub_dir)
        
        file1 = os.path.join(self.test_project_dir, 'test.py')
        file2 = os.path.join(sub_dir, 'test2.py')
        invalid_file = os.path.join(self.test_project_dir, 'test.exe')
        
        with open(file1, 'w') as f:
            f.write('test')
        with open(file2, 'w') as f:
            f.write('test')
        with open(invalid_file, 'w') as f:
            f.write('test')
        
        result = self.file_utils.get_all_files(self.test_project_dir)
        
        self.assertEqual(len(result), 2)
        self.assertIn('test.py', result)
        self.assertIn(os.path.join('subdir', 'test2.py'), result)
        self.assertNotIn('test.exe', result)

    def test_get_file_size(self):
        """Test getting file size"""
        test_file = os.path.join(self.test_project_dir, 'size_test.txt')
        content = '1234567890'
        with open(test_file, 'w') as f:
            f.write(content)
        
        result = self.file_utils.get_file_size(test_file)
        self.assertEqual(result, 10)

    def test_check_file_size_limit(self):
        """Test file size limit check"""
        test_file = os.path.join(self.test_project_dir, 'size_limit_test.txt')
        content = 'x' * 100
        with open(test_file, 'w') as f:
            f.write(content)
        
        self.assertTrue(self.file_utils.check_file_size_limit(test_file, 200))
        self.assertFalse(self.file_utils.check_file_size_limit(test_file, 50))

    def test_create_directory_structure(self):
        """Test creating directory structure"""
        target_dir = os.path.join(self.test_dir, 'target_structure')
        
        self.file_utils.create_directory_structure(self.test_project_dir, target_dir)
        
        self.assertTrue(os.path.exists(target_dir))

    def test_cleanup_observers(self):
        """Test observer cleanup"""
        self.file_utils.cleanup_observers()
        self.assertEqual(len(self.file_utils.observers), 0)


if __name__ == '__main__':
    unittest.main()
