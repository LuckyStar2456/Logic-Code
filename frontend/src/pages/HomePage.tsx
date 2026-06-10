import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import { FolderOpen, Code, ChevronRight, Sparkles, HelpCircle } from 'lucide-react'
import { WelcomeGuide } from '../components/WelcomeGuide'

interface HomePageProps {
  onSelectProject: (path: string) => void
}

export default function HomePage({ onSelectProject }: HomePageProps) {
  const [selectedPath, setSelectedPath] = useState('')
  const [loading, setLoading] = useState(false)
  const [showGuide, setShowGuide] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    const hasSeenGuide = localStorage.getItem('logic_code_guide_seen')
    if (!hasSeenGuide) {
      setShowGuide(true)
    }
  }, [])

  const handleCloseGuide = () => {
    setShowGuide(false)
    localStorage.setItem('logic_code_guide_seen', 'true')
  }

  const handleSelectFolder = async () => {
    if (window.electron) {
      const result = await window.electron.selectFolder()
      if (result) {
        setSelectedPath(result)
        onSelectProject(result)
      }
    } else {
      try {
        if ((window as any).showDirectoryPicker) {
          const directoryHandle = await (window as any).showDirectoryPicker()
          const fullPath = await getFullPath(directoryHandle)
          setSelectedPath(fullPath)
          onSelectProject(fullPath)
        } else {
          const input = document.createElement('input')
          input.type = 'file'
          input.webkitdirectory = true
          input.multiple = false
          input.onchange = async (e) => {
            const target = e.target as HTMLInputElement
            if (target.files && target.files.length > 0) {
              const file = target.files[0]
              let path = ''
              if ((file as any).path) {
                path = (file as any).path
              } else if (file.webkitRelativePath) {
                const parts = file.webkitRelativePath.split('/')
                parts.pop()
                path = parts.join('/')
              } else {
                path = file.name
              }
              setSelectedPath(path)
              onSelectProject(path)
            }
          }
          input.click()
        }
      } catch (error) {
        console.error('Error selecting folder:', error)
        alert('选择目录失败，请重试')
      }
    }
  }

  const getFullPath = async (handle: any): Promise<string> => {
    const parts: string[] = []
    let current = handle
    while (current) {
      parts.unshift(current.name)
      current = await current.parent?.resolve()
    }
    return parts.join('/')
  }

  const handleOpenIDE = async () => {
    if (!selectedPath) return
    setLoading(true)
    try {
      const response = await fetch('/api/project/select', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: selectedPath }),
      })
      
      const data = await response.json()
      
      if (!response.ok) {
        let errorMessage = data.detail || data.message || `HTTP error! status: ${response.status}`
        
        if (typeof errorMessage === 'object') {
          errorMessage = JSON.stringify(errorMessage, null, 2)
        }
        
        showErrorDialog('项目打开失败', errorMessage)
        return
      }
      
      if (data.success) {
        if (data.warning) {
          console.warn('Project opened with warning:', data.warning)
        }
        navigate('/ide')
      } else {
        showErrorDialog('项目打开失败', data.message || '无法打开项目，请检查目录权限')
      }
    } catch (error: any) {
      console.error('Error selecting project:', error)
      const errorMessage = getErrorMessage(error)
      showErrorDialog('连接失败', errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const getErrorMessage = (error: any): string => {
    if (error.message?.includes('Failed to fetch')) {
      return '无法连接到后端服务，请确保：\n• 后端服务已启动\n• 端口 8000 未被占用\n• 网络连接正常'
    }
    if (error.message?.includes('HTTP error')) {
      return '服务器响应异常，请检查后端服务状态\n或查看项目目录下的 logs 文件夹获取详细日志'
    }
    if (error.message?.includes('Permission')) {
      return '没有权限访问该目录，请尝试：\n• 以管理员身份运行\n• 检查目录权限设置'
    }
    if (error.message?.includes('ENOENT') || error.message?.includes('不存在')) {
      return '指定的目录不存在，请重新选择'
    }
    return `未知错误：${error.message || error}\n\n请查看项目目录下的 logs 文件夹获取详细日志`
  }

  const showErrorDialog = (title: string, message: string) => {
    if (window.electron) {
      window.electron.showError(title, message)
    } else {
      alert(`${title}\n\n${message}`)
    }
  }

  useEffect(() => {
    if (selectedPath) {
      handleOpenIDE()
    }
  }, [selectedPath])

  return (
    <Container>
      <Header>
        <Logo>
          <Sparkles className="logo-icon" />
          <span>Logic Code</span>
        </Logo>
        <Subtitle>AI代码逻辑化工具</Subtitle>
        <HelpButton onClick={() => setShowGuide(true)} title="查看使用指引">
          <HelpCircle size={20} />
        </HelpButton>
      </Header>

      <MainContent>
        <ProjectSelector>
          <SelectorHeader>
            <FolderOpen className="folder-icon" />
            <span>选择项目目录</span>
          </SelectorHeader>
          
          <PathDisplay>
            {selectedPath ? (
              <span>{selectedPath}</span>
            ) : (
              <Placeholder>未选择项目目录...</Placeholder>
            )}
          </PathDisplay>

          <SelectButton onClick={handleSelectFolder} $disabled={loading}>
            <FolderOpen className="btn-icon" />
            <span>{loading ? '正在打开...' : '浏览'}</span>
          </SelectButton>
        </ProjectSelector>

        <IDEPreview>
          <IDEIcon>
            <Code />
          </IDEIcon>
          <IDEInfo>
            <IDETitle>IDE 模式</IDETitle>
            <IDEDescription>类VSCode的图形化界面，支持代码与逻辑对比显示</IDEDescription>
          </IDEInfo>
          <ArrowIcon>
            <ChevronRight />
          </ArrowIcon>
        </IDEPreview>
      </MainContent>

      {loading && (
        <LoadingOverlay>
          <LoadingSpinner />
          <LoadingText>正在加载项目...</LoadingText>
        </LoadingOverlay>
      )}

      {showGuide && <WelcomeGuide onClose={handleCloseGuide} />}
    </Container>
  )
}

const Container = styled.div`
  min-height: 100vh;
  background: linear-gradient(135deg, #1e1e1e 0%, #2d2d30 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 20px;
`

const Header = styled.header`
    text-align: center;
    margin-bottom: 60px;
    position: relative;
  `

const Logo = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  font-size: 36px;
  font-weight: bold;
  color: #569cd6;
  
  .logo-icon {
    color: #4ec9b0;
    animation: sparkle 2s ease-in-out infinite;
  }

  @keyframes sparkle {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.5; }
  }
`

const Subtitle = styled.p`
  color: #858585;
  font-size: 16px;
  margin-top: 8px;
`

const HelpButton = styled.button`
  position: fixed;
  top: 20px;
  right: 20px;
  background: rgba(255, 255, 255, 0.1);
  border: none;
  color: #858585;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
  z-index: 100;

  &:hover {
    background: rgba(255, 255, 255, 0.2);
    color: #d4d4d4;
    transform: scale(1.1);
  }
`

const MainContent = styled.main`
  width: 100%;
  max-width: 500px;
  display: flex;
  flex-direction: column;
  gap: 24px;
`

const ProjectSelector = styled.div`
  background: #252526;
  border-radius: 12px;
  padding: 24px;
  border: 1px solid #3c3c3c;
`

const SelectorHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  color: #d4d4d4;
  font-size: 14px;
  margin-bottom: 16px;
  
  .folder-icon {
    color: #dcdcaa;
  }
`

const PathDisplay = styled.div`
  background: #1e1e1e;
  border-radius: 8px;
  padding: 12px 16px;
  margin-bottom: 16px;
  font-family: 'Consolas', monospace;
  font-size: 13px;
  color: #ce9178;
  word-break: break-all;
`

const Placeholder = styled.span`
  color: #6b6b6b;
`

const SelectButton = styled.button<{ $disabled?: boolean }>`
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 14px 24px;
  background: #007acc;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 15px;
  cursor: ${props => props.$disabled ? 'not-allowed' : 'pointer'};
  transition: all 0.2s;

  &:hover:not(:disabled) {
    background: #0066b8;
    transform: translateY(-1px);
  }

  &:disabled {
    background: #3c3c3c;
  }

  .btn-icon {
    font-size: 16px;
  }
`

const IDEPreview = styled.div`
  background: #252526;
  border-radius: 12px;
  padding: 20px;
  border: 1px solid #3c3c3c;
  display: flex;
  align-items: center;
  gap: 16px;
`

const IDEIcon = styled.div`
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: linear-gradient(135deg, #007acc, #005a9e);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  color: white;
`

const IDEInfo = styled.div`
  flex: 1;
`

const IDETitle = styled.h3`
  color: #d4d4d4;
  font-size: 15px;
  font-weight: 600;
  margin-bottom: 4px;
`

const IDEDescription = styled.p`
  color: #858585;
  font-size: 13px;
`

const ArrowIcon = styled.div`
  color: #6b6b6b;
`

const LoadingOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 1000;
`

const LoadingSpinner = styled.div`
  width: 50px;
  height: 50px;
  border: 3px solid #3c3c3c;
  border-top-color: #007acc;
  border-radius: 50%;
  animation: spin 1s linear infinite;

  @keyframes spin {
    to { transform: rotate(360deg); }
  }
`

const LoadingText = styled.p`
  color: #858585;
  margin-top: 16px;
  font-size: 14px;
`