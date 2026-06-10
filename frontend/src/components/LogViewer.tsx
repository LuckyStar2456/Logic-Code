import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { FileText, AlertTriangle, XCircle, RefreshCw, Download, Trash2 } from 'lucide-react';
import { logger } from '../utils/logger';

const Container = styled.div`
  background: #252526;
  border-radius: 12px;
  border: 1px solid #3c3c3c;
  padding: 20px;
  max-height: 500px;
  overflow-y: auto;
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
`;

const Title = styled.h3`
  color: #d4d4d4;
  font-size: 18px;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const ButtonGroup = styled.div`
  display: flex;
  gap: 8px;
`;

const Button = styled.button<{ $variant?: 'primary' | 'danger' }>`
  padding: 8px 16px;
  border-radius: 6px;
  border: none;
  font-size: 13px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 6px;
  transition: all 0.2s;

  background: ${props => props.$variant === 'danger' ? '#d32f2f' : props.$variant === 'primary' ? '#007acc' : '#3c3c3c'};
  color: white;

  &:hover {
    opacity: 0.9;
    transform: translateY(-1px);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
  }
`;

const TabContainer = styled.div`
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  border-bottom: 1px solid #3c3c3c;
  padding-bottom: 12px;
`;

const Tab = styled.button<{ $active: boolean }>`
  padding: 8px 16px;
  border-radius: 6px;
  border: none;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
  background: ${props => props.$active ? '#007acc' : '#3c3c3c'};
  color: white;

  &:hover {
    opacity: 0.9;
  }
`;

const LogList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const LogItem = styled.div<{ $level: 'error' | 'warning' | 'info' }>`
  padding: 12px;
  border-radius: 6px;
  background: ${props => {
    switch (props.$level) {
      case 'error': return 'rgba(211, 47, 47, 0.1)';
      case 'warning': return 'rgba(255, 152, 0, 0.1)';
      default: return '#1e1e1e';
    }
  }};
  border-left: 3px solid ${props => {
    switch (props.$level) {
      case 'error': return '#d32f2f';
      case 'warning': return '#ff9800';
      default: return '#007acc';
    }
  }};
  font-family: 'Consolas', monospace;
  font-size: 12px;
`;

const LogTimestamp = styled.span`
  color: #858585;
  margin-right: 12px;
`;

const LogLevel = styled.span<{ $level: 'error' | 'warning' | 'info' }>`
  font-weight: bold;
  margin-right: 12px;
  color: ${props => {
    switch (props.$level) {
      case 'error': return '#d32f2f';
      case 'warning': return '#ff9800';
      default: return '#007acc';
    }
  }};
`;

const LogMessage = styled.span`
  color: #d4d4d4;
  display: block;
  margin-top: 4px;
  word-break: break-all;
`;

const LogStack = styled.pre`
  color: #858585;
  margin-top: 8px;
  font-size: 11px;
  white-space: pre-wrap;
  overflow-x: auto;
  max-height: 100px;
  overflow-y: auto;
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 40px;
  color: #858585;
`;

const LogViewerComponent: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'all' | 'error' | 'warning'>('all');
  const [logs, setLogs] = useState(logger.getLogs());

  useEffect(() => {
    const interval = setInterval(() => {
      if (activeTab === 'all') {
        setLogs(logger.getLogs());
      } else {
        setLogs(logger.getLogs(activeTab));
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [activeTab]);

  const handleRefresh = () => {
    if (activeTab === 'all') {
      setLogs(logger.getLogs());
    } else {
      setLogs(logger.getLogs(activeTab));
    }
  };

  const handleClear = () => {
    if (confirm('确定要清空所有日志吗？')) {
      logger.clearLogs();
      setLogs([]);
    }
  };

  const handleExport = () => {
    const url = logger.exportLogs();
    const a = document.createElement('a');
    a.href = url;
    a.download = `logic_code_logs_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Container>
      <Header>
        <Title>
          {activeTab === 'error' ? <XCircle size={20} /> : activeTab === 'warning' ? <AlertTriangle size={20} /> : <FileText size={20} />}
          {activeTab === 'error' ? '错误日志' : activeTab === 'warning' ? '警告日志' : '所有日志'}
        </Title>
        <ButtonGroup>
          <Button onClick={handleRefresh}>
            <RefreshCw size={14} />
            刷新
          </Button>
          <Button onClick={handleExport}>
            <Download size={14} />
            导出
          </Button>
          <Button $variant="danger" onClick={handleClear}>
            <Trash2 size={14} />
            清空
          </Button>
        </ButtonGroup>
      </Header>

      <TabContainer>
        <Tab $active={activeTab === 'all'} onClick={() => setActiveTab('all')}>
          所有 ({logger.getLogs().length})
        </Tab>
        <Tab $active={activeTab === 'error'} onClick={() => setActiveTab('error')}>
          错误 ({logger.getLogs('error').length})
        </Tab>
        <Tab $active={activeTab === 'warning'} onClick={() => setActiveTab('warning')}>
          警告 ({logger.getLogs('warning').length})
        </Tab>
      </TabContainer>

      {logs.length === 0 ? (
        <EmptyState>暂无 {activeTab === 'all' ? '' : activeTab} 日志</EmptyState>
      ) : (
        <LogList>
          {logs.slice().reverse().map((log, index) => (
            <LogItem key={index} $level={log.level}>
              <LogTimestamp>{new Date(log.timestamp).toLocaleString()}</LogTimestamp>
              <LogLevel $level={log.level}>
                {log.level.toUpperCase()}
              </LogLevel>
              <LogMessage>{log.message}</LogMessage>
              {log.stack && <LogStack>{log.stack}</LogStack>}
            </LogItem>
          ))}
        </LogList>
      )}
    </Container>
  );
};

export default LogViewerComponent;
