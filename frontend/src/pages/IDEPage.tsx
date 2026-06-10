import { useState, useEffect, useCallback } from 'react'
import styled from 'styled-components'
import Editor from '@monaco-editor/react'
import { 
  Folder, File, ChevronDown, ChevronRight, Save, 
  Home, RefreshCw, Eye, EyeOff, MessageSquare, Terminal as TerminalIcon, Settings
} from 'lucide-react'
import ChatPanel from '../components/ChatPanel'
import Terminal from '../components/Terminal'
import SettingsPanel from '../components/SettingsPanel'
import APIKeyPrompt from '../components/APIKeyPrompt'
import { useStore } from '../store/useStore'
import { useAPIKeyChecker } from '../hooks/useAPIKeyChecker'
import { projectAPI, fileAPI, logicAPI } from '../services/api'
import type { FileNode } from '../types'

interface IDEPageProps {
  projectPath: string
}

export default function IDEPage({ projectPath }: IDEPageProps) {
  const storeFiles = useStore((state) => state.files)
  const storeSelectedFile = useStore((state) => state.selectedFile)
  const setStoreFiles = useStore((state) => state.setFiles)
  const setStoreSelectedFile = useStore((state) => state.setSelectedFile)
  const setLoading = useStore((state) => state.setLoading)
  const showLogicPanel = useStore((state) => state.showLogicPanel)
  const sidebarCollapsed = useStore((state) => state.sidebarCollapsed)
  const toggleLogicPanel = useStore((state) => state.toggleLogicPanel)
  const toggleSidebar = useStore((state) => state.toggleSidebar)
  
  const [files, setFiles] = useState<FileNode[]>([])
  const [selectedFile, setSelectedFile] = useState<string>('')
  const [codeContent, setCodeContent] = useState('')
  const [logicContent, setLogicContent] = useState('')
  const [localLoading, setLocalLoading] = useState(false)
  const [loadingMessage, setLoadingMessage] = useState('')
  const [chatOpen, setChatOpen] = useState(false)
  const [terminalOpen, setTerminalOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set())
  const [showAPIKeyPrompt, setShowAPIKeyPrompt] = useState(false)
  
  const { hasApiKey, loading: checkingAPIKey } = useAPIKeyChecker()

  useEffect(() => {
    if (!checkingAPIKey && !hasApiKey) {
      setShowAPIKeyPrompt(true)
    }
  }, [hasApiKey, checkingAPIKey])

  const handleConfigureAPIKey = useCallback(() => {
    setShowAPIKeyPrompt(false)
    setSettingsOpen(true)
  }, [])

  useEffect(() => {
    if (storeFiles.length > 0) {
      setFiles(storeFiles)
    }
  }, [storeFiles])

  useEffect(() => {
    if (storeSelectedFile) {
      setSelectedFile(storeSelectedFile)
    }
  }, [storeSelectedFile])

  useEffect(() => {
    if (projectPath) {
      loadFiles()
    }
  }, [projectPath])

  useEffect(() => {
    if (!projectPath) {
      console.warn('IDEPage: projectPath is empty, redirecting to home')
    }
  }, [projectPath])

  useEffect(() => {
    const handleOpenSettings = () => {
      setSettingsOpen(true)
    }
    
    window.addEventListener('open-settings', handleOpenSettings)
    return () => {
      window.removeEventListener('open-settings', handleOpenSettings)
    }
  }, [])

  useEffect(() => {
    if (selectedFile) {
      loadFileContents(selectedFile)
    }
  }, [selectedFile])

  const loadFiles = async () => {
    try {
      const data = await projectAPI.getFiles(projectPath)
      if (data.success) {
        const fileTree = buildFileTree(data.files)
        setFiles(fileTree)
        setStoreFiles(fileTree)
      }
    } catch (error) {
      console.error('Error loading files:', error)
    }
  }

  const buildFileTree = (fileList: string[]): FileNode[] => {
    const root: FileNode[] = []
    const dirMap = new Map<string, FileNode>()

    const normalizePath = (path: string): string => {
      return path.replace(/\\/g, '/')
    }

    fileList.forEach(filePath => {
      const normalizedPath = normalizePath(filePath)
      const parts = normalizedPath.split('/').filter(part => part)
      let currentPath = ''
      let parentList = root

      parts.forEach((part, index) => {
        currentPath = index === 0 ? part : `${currentPath}/${part}`
        const isLast = index === parts.length - 1
        
        if (isLast) {
          const existingFile = parentList.find(node => node.name === part && !node.isDirectory)
          if (!existingFile) {
            parentList.push({
              name: part,
              path: normalizedPath,
              isDirectory: false
            })
          }
        } else {
          let dirNode = dirMap.get(currentPath)
          if (!dirNode) {
            dirNode = {
              name: part,
              path: currentPath,
              isDirectory: true,
              children: []
            }
            dirMap.set(currentPath, dirNode)
            parentList.push(dirNode)
          }
          parentList = dirNode.children!
        }
      })
    })

    const sortNodes = (nodes: FileNode[]): FileNode[] => {
      return nodes.sort((a, b) => {
        if (a.isDirectory && !b.isDirectory) return -1
        if (!a.isDirectory && b.isDirectory) return 1
        return a.name.localeCompare(b.name)
      })
    }

    const recursivelySort = (nodes: FileNode[]): void => {
      sortNodes(nodes)
      nodes.forEach(node => {
        if (node.isDirectory && node.children) {
          recursivelySort(node.children)
        }
      })
    }

    recursivelySort(root)

    return root
  }

  const [logicEditorKey, setLogicEditorKey] = useState(0)

  useEffect(() => {
    if (showLogicPanel) {
      setTimeout(() => {
        setLogicEditorKey(prev => prev + 1)
      }, 50)
      
      setTimeout(() => {
        window.dispatchEvent(new Event('resize'))
      }, 150)
    }
  }, [showLogicPanel])

  const loadFileContents = async (filePath: string) => {
    setLocalLoading(true)
    setLoading(true, '加载代码...')
    setLoadingMessage('加载代码...')
    
    try {
      const [codeData, logicData] = await Promise.all([
        fileAPI.getContent(projectPath, filePath),
        logicAPI.getContent(projectPath, filePath)
      ])

      if (codeData.success) {
        setCodeContent(codeData.content || '')
      } else {
        setCodeContent('')
        if (codeData.message) {
          alert(`加载代码失败：${codeData.message}`)
        }
      }

      if (logicData.success) {
        setLogicContent(logicData.content || '')
        if (logicData.generated) {
          setLoadingMessage('逻辑生成完成')
        }
      } else {
        setLogicContent('')
        if (logicData.message) {
          console.warn('加载逻辑内容失败:', logicData.message)
        }
      }
    } catch (error) {
      console.error('Error loading file contents:', error)
      const errorMsg = error instanceof Error ? error.message : '加载文件失败，请检查网络连接或后端服务'
      setCodeContent('')
      setLogicContent('')
      alert(errorMsg)
    } finally {
      setTimeout(() => {
        setLocalLoading(false)
        setLoading(false)
        setLoadingMessage('')
      }, 500)
    }
  }

  const handleCodeChange = (value: string | undefined) => {
    if (value !== undefined) {
      setCodeContent(value)
    }
  }

  const handleLogicChange = (value: string | undefined) => {
    if (value !== undefined) {
      setLogicContent(value)
    }
  }

  const saveCode = async () => {
    if (!selectedFile || !codeContent) return
    
    setLocalLoading(true)
    setLoading(true, '保存中...')
    setLoadingMessage('保存中...')
    
    try {
      const data = await fileAPI.save(projectPath, selectedFile, codeContent)
      if (data.success) {
        setLoadingMessage('保存成功')
        
        const logicData = await logicAPI.getContent(projectPath, selectedFile)
        if (logicData.success) {
          setLogicContent(logicData.content)
        }
      } else {
        setLoadingMessage('保存失败')
        alert(`保存失败：${data.message || '未知错误'}`)
      }
    } catch (error) {
      console.error('Error saving file:', error)
      setLoadingMessage('保存失败')
      alert(`保存失败：${error instanceof Error ? error.message : '网络错误，请检查后端服务'}`)
    } finally {
      setTimeout(() => {
        setLocalLoading(false)
        setLoading(false)
        setLoadingMessage('')
      }, 1000)
    }
  }

  const saveLogic = async () => {
    if (!selectedFile || !logicContent) return
    
    setLocalLoading(true)
    setLoading(true, '保存逻辑...')
    setLoadingMessage('保存逻辑...')
    
    try {
      const data = await logicAPI.save(projectPath, `${selectedFile}.md`, logicContent)
      if (data.success) {
        setLoadingMessage('逻辑保存成功')
      } else {
        setLoadingMessage('保存失败')
        alert(`保存逻辑失败：${data.message || '未知错误'}`)
      }
    } catch (error) {
      console.error('Error saving logic:', error)
      setLoadingMessage('保存失败')
      alert(`保存逻辑失败：${error instanceof Error ? error.message : '网络错误，请检查后端服务'}`)
    } finally {
      setTimeout(() => {
        setLocalLoading(false)
        setLoading(false)
        setLoadingMessage('')
      }, 1000)
    }
  }

  const handleFileSelect = (filePath: string, isDirectory: boolean) => {
    if (!isDirectory) {
      setSelectedFile(filePath)
      setStoreSelectedFile(filePath)
    }
  }

  const renderFileTree = (nodes: FileNode[], depth: number = 0): React.ReactNode => {
    return nodes.map((node, index) => {
      const isExpanded = expandedFolders.has(node.path)
      return (
        <div key={`${node.path}-${index}`}>
          <TreeItem
            onClick={() => {
              if (node.isDirectory) {
                setExpandedFolders(prev => {
                  const next = new Set(prev)
                  if (next.has(node.path)) {
                    next.delete(node.path)
                  } else {
                    next.add(node.path)
                  }
                  return next
                })
              } else {
                handleFileSelect(node.path, false)
              }
            }}
            $isSelected={!node.isDirectory && selectedFile === node.path}
            $depth={depth}
          >
            {node.isDirectory ? (
              <>
                {isExpanded ? (
                  <ChevronDown size={14} className="tree-icon" />
                ) : (
                  <ChevronRight size={14} className="tree-icon" />
                )}
                <Folder size={14} className="folder-icon" />
              </>
            ) : (
              <>
                <span className="tree-spacer" />
                <File size={14} className="file-icon" />
              </>
            )}
            <span className="tree-label" title={node.path}>{node.name}</span>
          </TreeItem>
          {isExpanded && node.children && renderFileTree(node.children, depth + 1)}
        </div>
      )
    })
  }

  const getFileExtension = (filename: string): string => {
    const parts = filename.split('.')
    return parts.length > 1 ? parts[parts.length - 1] : ''
  }

  return (
    <IDELayout>
      <Sidebar $collapsed={sidebarCollapsed}>
        <SidebarHeader>
          <button onClick={toggleSidebar}>
            {sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </SidebarHeader>
        
        {!sidebarCollapsed && (
          <>
            <TreeHeader>
              <Folder size={14} />
              <span>Explorer</span>
            </TreeHeader>
            <TreeContainer>
              {files.length > 0 ? (
                renderFileTree(files)
              ) : (
                <EmptyState>No files found</EmptyState>
              )}
            </TreeContainer>
          </>
        )}
      </Sidebar>

      <MainArea>
        <Toolbar>
          <ToolbarLeft>
            <ToolbarBtn onClick={() => window.history.back()}>
              <Home size={16} />
            </ToolbarBtn>
            <ToolbarBtn onClick={loadFiles}>
              <RefreshCw size={16} />
            </ToolbarBtn>
            <Divider />
            <ToolbarBtn className="primary" onClick={saveCode}>
              <Save size={16} />
              <span>保存代码</span>
            </ToolbarBtn>
            <ToolbarBtn onClick={saveLogic}>
              <Save size={16} />
              <span>保存逻辑</span>
            </ToolbarBtn>
          </ToolbarLeft>
          
          <ToolbarRight>
            <ToolbarBtn onClick={toggleLogicPanel}>
              {showLogicPanel ? <Eye size={16} /> : <EyeOff size={16} />}
              <span>{showLogicPanel ? '隐藏逻辑' : '显示逻辑'}</span>
            </ToolbarBtn>
            <ToolbarBtn onClick={() => setChatOpen(!chatOpen)}>
              <MessageSquare size={16} />
              <span>Chat</span>
            </ToolbarBtn>
            <ToolbarBtn onClick={() => setTerminalOpen(!terminalOpen)}>
              <TerminalIcon size={16} />
              <span>Terminal</span>
            </ToolbarBtn>
            <ToolbarBtn onClick={() => setSettingsOpen(!settingsOpen)}>
              <Settings size={16} />
              <span>设置</span>
            </ToolbarBtn>
          </ToolbarRight>
        </Toolbar>

        <EditorArea>
          <CodePanel $showLogic={showLogicPanel}>
            <PanelHeader>
              <File size={14} />
              <span>{selectedFile || '未选择文件'}</span>
            </PanelHeader>
            {localLoading ? (
              <LoadingOverlay>
                <LoadingSpinner />
                <span>{loadingMessage}</span>
              </LoadingOverlay>
            ) : (
              <Editor
                height="100%"
                language={getFileExtension(selectedFile)}
                value={codeContent}
                onChange={handleCodeChange}
                theme="vs-dark"
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  fontFamily: 'Consolas, monospace',
                  automaticLayout: true,
                  scrollBeyondLastLine: false
                }}
              />
            )}
          </CodePanel>

          {showLogicPanel && (
            <LogicPanel>
              <PanelHeader>
                <Eye size={14} />
                <span>逻辑化文本</span>
              </PanelHeader>
              {localLoading ? (
                <LoadingOverlay>
                  <LoadingSpinner />
                  <span>{loadingMessage}</span>
                </LoadingOverlay>
              ) : !hasApiKey ? (
                <NoAPIOverlay>
                  <div className="no-api-icon">🔒</div>
                  <h3>暂未配置模型API</h3>
                  <p>转写功能不可用，请先在设置中配置API密钥</p>
                  <button onClick={() => { setShowAPIKeyPrompt(true); setSettingsOpen(true); }}>
                    去配置
                  </button>
                </NoAPIOverlay>
              ) : (
                <Editor
                  key={logicEditorKey}
                  height="100%"
                  language="markdown"
                  value={logicContent}
                  onChange={handleLogicChange}
                  theme="vs-dark"
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    fontFamily: 'Consolas, monospace',
                    automaticLayout: true,
                    scrollBeyondLastLine: false,
                    readOnly: false
                  }}
                />
              )}
            </LogicPanel>
          )}
        </EditorArea>
      </MainArea>

      {chatOpen && (
        <ChatPanel
          isOpen={chatOpen}
          onClose={() => setChatOpen(false)}
          projectPath={projectPath}
          theme="dark"
          hasApiKey={hasApiKey}
        />
      )}
      
      {terminalOpen && (
        <Terminal
          isOpen={terminalOpen}
          onClose={() => setTerminalOpen(false)}
          projectPath={projectPath}
        />
      )}
      
      {settingsOpen && (
        <SettingsPanel
          isOpen={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          projectPath={projectPath}
        />
      )}
      
      {showAPIKeyPrompt && (
        <APIKeyPrompt
          onConfigure={handleConfigureAPIKey}
          onClose={() => setShowAPIKeyPrompt(false)}
        />
      )}
    </IDELayout>
  )
}

const ChevronLeft = styled(ChevronRight)`
  transform: rotate(180deg);
`

const IDELayout = styled.div`
  display: flex;
  height: 100vh;
  width: 100vw;
  background: #1e1e1e;
`

const Sidebar = styled.aside<{ $collapsed: boolean }>`
  width: ${props => props.$collapsed ? '48px' : '250px'};
  background: #252526;
  border-right: 1px solid #3c3c3c;
  display: flex;
  flex-direction: column;
  transition: width 0.2s;
`

const SidebarHeader = styled.div`
  padding: 8px;
  border-bottom: 1px solid #3c3c3c;
  
  button {
    width: 100%;
    padding: 8px;
    background: transparent;
    border: none;
    color: #858585;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    
    &:hover {
      background: #3c3c3c;
      color: #d4d4d4;
    }
  }
`

const TreeHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  color: #858585;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
`

const TreeContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 4px 0;
`

const EmptyState = styled.div`
  padding: 20px;
  color: #6b6b6b;
  font-size: 13px;
  text-align: center;
`

const TreeItem = styled.div<{ $isSelected: boolean; $depth: number }>`
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px 4px ${props => props.$depth * 16 + 4}px;
  cursor: pointer;
  color: ${props => props.$isSelected ? '#569cd6' : '#d4d4d4'};
  font-size: 13px;
  
  &:hover {
    background: #3c3c3c;
  }
  
  .tree-icon {
    color: #858585;
    width: 16px;
    text-align: center;
  }
  
  .tree-spacer {
    width: 16px;
  }
  
  .folder-icon {
    color: #dcdcaa;
  }
  
  .file-icon {
    color: #ce9178;
  }
  
  .tree-label {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`

const MainArea = styled.main`
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`

const Toolbar = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #252526;
  border-bottom: 1px solid #3c3c3c;
`

const ToolbarLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
`

const ToolbarRight = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
`

const Divider = styled.div`
  width: 1px;
  height: 24px;
  background: #3c3c3c;
  margin: 0 8px;
`

const ToolbarBtn = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: transparent;
  border: none;
  border-radius: 4px;
  color: #d4d4d4;
  font-size: 13px;
  cursor: pointer;
  
  &:hover {
    background: #3c3c3c;
  }
  
  &.primary {
    background: #007acc;
    color: white;
    
    &:hover {
      background: #0066b8;
    }
  }
  
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`

const EditorArea = styled.div`
  flex: 1;
  display: flex;
  overflow: hidden;
  min-height: 0;
`

const CodePanel = styled.div<{ $showLogic: boolean }>`
  flex: ${props => props.$showLogic ? '1' : '1'};
  flex-basis: ${props => props.$showLogic ? '50%' : '100%'};
  min-width: ${props => props.$showLogic ? '300px' : 'auto'};
  display: flex;
  flex-direction: column;
  border-right: ${props => props.$showLogic ? '1px solid #3c3c3c' : 'none'};
  transition: flex-basis 0.3s ease, min-width 0.3s ease;
`

const LogicPanel = styled.div`
  flex: 1;
  flex-basis: 50%;
  min-width: 300px;
  display: flex;
  flex-direction: column;
  transition: flex-basis 0.3s ease, min-width 0.3s ease;
`

const PanelHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  background: #2d2d30;
  border-bottom: 1px solid #3c3c3c;
  color: #858585;
  font-size: 12px;
`

const LoadingOverlay = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: #858585;
`

const LoadingSpinner = styled.div`
  width: 32px;
  height: 32px;
  border: 2px solid #3c3c3c;
  border-top-color: #007acc;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  
  @keyframes spin {
    to { transform: rotate(360deg); }
  }
`

const NoAPIOverlay = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 40px;
  color: #858585;
  text-align: center;
  
  .no-api-icon {
    font-size: 48px;
    margin-bottom: 8px;
  }
  
  h3 {
    color: #d4d4d4;
    font-size: 16px;
    font-weight: 600;
    margin: 0;
  }
  
  p {
    font-size: 13px;
    color: #6b6b6b;
    margin: 0;
    line-height: 1.5;
  }
  
  button {
    margin-top: 12px;
    padding: 10px 24px;
    background: #007acc;
    border: none;
    border-radius: 4px;
    color: white;
    font-size: 14px;
    cursor: pointer;
    transition: background 0.2s;
    
    &:hover {
      background: #0066b8;
    }
  }
`