import { useState, useEffect } from 'react'
import styled from 'styled-components'
import { Settings, Database, Wrench, RefreshCw, Trash2, FileText, Plus, Trash, TestTube, Save, CheckCircle, AlertCircle } from 'lucide-react'
import type { MemoryContext, Skill } from '../types'
import LogViewer from '../components/LogViewer'

interface SettingsPageProps {
  projectPath: string
}

interface ModelConfig {
  name: string
  api_key: string
  base_url: string
  model_name: string
  max_tokens: number
  temperature: number
  timeout: number
  has_api_key?: boolean
}

interface Provider {
  name: string
  base_url: string
  default_model: string
  description: string
}

export default function SettingsPage({ projectPath }: SettingsPageProps) {
  const [activeTab, setActiveTab] = useState<'memory' | 'skills' | 'logs' | 'models'>('memory')
  const [modelConfigs, setModelConfigs] = useState<Record<string, ModelConfig>>({})
  const [providers, setProviders] = useState<Provider[]>([])
  const [selectedConfig, setSelectedConfig] = useState<string>('')
  const [editingConfig, setEditingConfig] = useState<ModelConfig | null>(null)
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)
  const [saveMessage, setSaveMessage] = useState('')
  const [memoryData, setMemoryData] = useState<MemoryContext | null>(null)
  const [skills, setSkills] = useState<Skill[]>([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (projectPath) {
      loadMemoryContext()
      loadSkills()
    }
    loadModelConfigs()
    loadProviders()
  }, [projectPath])

  const loadModelConfigs = async () => {
    try {
      const response = await fetch('/api/model/configs')
      const data = await response.json()
      if (data.success) {
        setModelConfigs(data.configs)
        if (Object.keys(data.configs).length > 0 && !selectedConfig) {
          setSelectedConfig(Object.keys(data.configs)[0])
          setEditingConfig(data.configs[Object.keys(data.configs)[0]])
        }
      }
    } catch (error) {
      console.error('Error loading model configs:', error)
    }
  }

  const loadProviders = async () => {
    try {
      const response = await fetch('/api/model/providers')
      const data = await response.json()
      if (data.success) {
        setProviders(data.providers)
      }
    } catch (error) {
      console.error('Error loading providers:', error)
    }
  }

  const handleSelectConfig = (name: string) => {
    setSelectedConfig(name)
    const config = modelConfigs[name]
    if (config) {
      setEditingConfig({ ...config })
      setTestResult(null)
      setSaveMessage('')
    }
  }

  const handleCreateConfig = () => {
    const newName = `config_${Date.now()}`
    setSelectedConfig(newName)
    setEditingConfig({
      name: newName,
      api_key: '',
      base_url: 'https://api.openai.com/v1',
      model_name: 'gpt-4o-mini',
      max_tokens: 4096,
      temperature: 0.7,
      timeout: 60
    })
    setTestResult(null)
    setSaveMessage('')
  }

  const handleDeleteConfig = async (name: string) => {
    if (name === 'default') {
      alert('不能删除默认配置')
      return
    }
    if (!confirm(`确定要删除配置 '${name}' 吗？`)) return

    try {
      const response = await fetch(`/api/model/config?name=${encodeURIComponent(name)}`, {
        method: 'DELETE'
      })
      const data = await response.json()
      if (data.success) {
        await loadModelConfigs()
        if (selectedConfig === name) {
          const remaining = Object.keys(modelConfigs)
          if (remaining.length > 0) {
            handleSelectConfig(remaining[0])
          } else {
            setSelectedConfig('')
            setEditingConfig(null)
          }
        }
      }
    } catch (error) {
      console.error('Error deleting config:', error)
    }
  }

  const handleProviderSelect = (provider: Provider) => {
    if (editingConfig) {
      setEditingConfig({
        ...editingConfig,
        base_url: provider.base_url,
        model_name: provider.default_model
      })
    }
  }

  const handleSaveConfig = async () => {
    if (!editingConfig) return

    try {
      const response = await fetch('/api/model/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingConfig)
      })
      const data = await response.json()
      if (data.success) {
        setSaveMessage(data.message)
        setTimeout(() => setSaveMessage(''), 3000)
        await loadModelConfigs()
      }
    } catch (error) {
      console.error('Error saving config:', error)
      setSaveMessage('保存失败')
    }
  }

  const handleTestConfig = async () => {
    if (!selectedConfig) return

    try {
      const response = await fetch(`/api/model/test?name=${encodeURIComponent(selectedConfig)}`)
      const data = await response.json()
      setTestResult(data)
      setTimeout(() => setTestResult(null), 5000)
    } catch (error) {
      console.error('Error testing config:', error)
    }
  }

  const loadMemoryContext = async () => {
    try {
      const response = await fetch(`/api/memory/context?project_path=${encodeURIComponent(projectPath)}`)
      const data = await response.json()
      if (data.success) {
        setMemoryData(data.context)
      }
    } catch (error) {
      console.error('Error loading memory context:', error)
    }
  }

  const loadSkills = async () => {
    try {
      const response = await fetch(`/api/skills/list?project_path=${encodeURIComponent(projectPath)}`)
      const data = await response.json()
      if (data.success) {
        setSkills(data.skills)
      }
    } catch (error) {
      console.error('Error loading skills:', error)
    }
  }

  const handleClearMemory = async () => {
    if (!confirm('确定要清除所有记忆数据吗？此操作不可撤销。')) return
    
    setLoading(true)
    try {
      const response = await fetch(`/api/memory/clear?project_path=${encodeURIComponent(projectPath)}`, {
        method: 'POST'
      })
      const data = await response.json()
      if (data.success) {
        setMessage('记忆已清除')
        loadMemoryContext()
      }
    } catch (error) {
      console.error('Error clearing memory:', error)
      setMessage('清除失败')
    } finally {
      setLoading(false)
    }
  }

  const handleCheckIntegrity = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/project/integrity?project_path=${encodeURIComponent(projectPath)}`)
      const data = await response.json()
      if (data.success) {
        if (data.needs_repair) {
          setMessage('检测到完整性问题，正在修复...')
          await fetch(`/api/project/repair?project_path=${encodeURIComponent(projectPath)}`, {
            method: 'POST'
          })
          setMessage('修复完成')
        } else {
          setMessage('项目完整性良好')
        }
      }
    } catch (error) {
      console.error('Error checking integrity:', error)
      setMessage('完整性检查失败')
    } finally {
      setLoading(false)
    }
  }

  const handleExecuteSkill = async (skillId: string, action: string) => {
    try {
      const response = await fetch(`/api/skills/execute?project_path=${encodeURIComponent(projectPath)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skill_id: skillId,
          action: action,
          params: { project_path: projectPath }
        })
      })
      const data = await response.json()
      if (data.success) {
        alert(`技能执行结果:\n${JSON.stringify(data.result, null, 2)}`)
      }
    } catch (error) {
      console.error('Error executing skill:', error)
    }
  }

  return (
    <SettingsContainer>
      <SettingsHeader>
        <SettingsIcon>
          <Settings size={24} />
        </SettingsIcon>
        <div>
          <h1>设置</h1>
          <p>管理项目记忆、技能和配置</p>
        </div>
      </SettingsHeader>

      <TabsContainer>
        <Tab 
          $active={activeTab === 'memory'} 
          onClick={() => setActiveTab('memory')}
        >
          <Database size={18} />
          <span>记忆管理</span>
        </Tab>
        <Tab 
          $active={activeTab === 'skills'} 
          onClick={() => setActiveTab('skills')}
        >
          <Wrench size={18} />
          <span>技能管理</span>
        </Tab>
        <Tab 
          $active={activeTab === 'models'} 
          onClick={() => setActiveTab('models')}
        >
          <Settings size={18} />
          <span>模型配置</span>
        </Tab>
        <Tab 
          $active={activeTab === 'logs'} 
          onClick={() => setActiveTab('logs')}
        >
          <FileText size={18} />
          <span>日志查看</span>
        </Tab>
      </TabsContainer>

      <ContentContainer>
        {activeTab === 'memory' && (
          <MemorySection>
            <SectionHeader>
              <h2>记忆模块</h2>
              <div className="actions">
                <ActionButton onClick={handleCheckIntegrity} disabled={loading}>
                  <RefreshCw size={16} />
                  <span>检查完整性</span>
                </ActionButton>
                <ActionButton danger onClick={handleClearMemory} disabled={loading}>
                  <Trash2 size={16} />
                  <span>清除记忆</span>
                </ActionButton>
              </div>
            </SectionHeader>

            {message && <MessageBox>{message}</MessageBox>}

            <InfoCard>
              <h3>记忆上下文</h3>
              <pre>{memoryData ? JSON.stringify(memoryData, null, 2) : '暂无记忆数据'}</pre>
            </InfoCard>

            <InfoCard>
              <h3>记忆存储位置</h3>
              <p className="path">.logic_code/memory.json</p>
              <p className="path">.logic_code/context.json</p>
              <p className="path">.logic_code/conversations.json</p>
            </InfoCard>
          </MemorySection>
        )}

        {activeTab === 'skills' && (
          <SkillsSection>
            <SectionHeader>
              <h2>技能模块</h2>
            </SectionHeader>

            <SkillsList>
              {skills.map((skill) => (
                <SkillCard key={skill.id}>
                  <SkillInfo>
                    <h3>{skill.info?.name || skill.id}</h3>
                    <p>{skill.info?.description || 'No description'}</p>
                    <Badge $enabled={skill.enabled}>
                      {skill.enabled ? '已启用' : '已禁用'}
                    </Badge>
                  </SkillInfo>
                  <SkillActions>
                    <button onClick={() => handleExecuteSkill(skill.id, skill.info?.entry_point || 'execute')}>
                      执行
                    </button>
                  </SkillActions>
                </SkillCard>
              ))}
            </SkillsList>

            <SkillCard style={{ borderStyle: 'dashed' }}>
              <SkillInfo>
                <h3>添加自定义技能</h3>
                <p>支持Python编写的自定义技能</p>
              </SkillInfo>
              <SkillActions>
                <button disabled>即将推出</button>
              </SkillActions>
            </SkillCard>
          </SkillsSection>
        )}

        {activeTab === 'models' && (
          <ModelsSection>
            <SectionHeader>
              <h2>模型配置</h2>
              <ActionButton onClick={handleCreateConfig}>
                <Plus size={16} />
                <span>添加配置</span>
              </ActionButton>
            </SectionHeader>

            {!editingConfig && (
              <EmptyState>
                <Settings size={48} />
                <p>暂无模型配置，请点击上方按钮添加</p>
              </EmptyState>
            )}

            {editingConfig && (
              <ModelConfigContainer>
                <ConfigList>
                  {Object.keys(modelConfigs).map((name) => (
                    <ConfigItem 
                      key={name} 
                      $active={selectedConfig === name}
                      onClick={() => handleSelectConfig(name)}
                    >
                      <span>{name}</span>
                      {name !== 'default' && (
                        <DeleteButton onClick={(e) => {
                          e.stopPropagation()
                          handleDeleteConfig(name)
                        }}>
                          <Trash size={14} />
                        </DeleteButton>
                      )}
                    </ConfigItem>
                  ))}
                </ConfigList>

                <ConfigForm>
                  <FormSection>
                    <h3>配置名称</h3>
                    <input
                      type="text"
                      value={editingConfig.name}
                      onChange={(e) => setEditingConfig({ ...editingConfig, name: e.target.value })}
                    />
                  </FormSection>

                  <FormSection>
                    <h3>选择服务商</h3>
                    <ProvidersGrid>
                      {providers.map((provider) => (
                        <ProviderCard 
                          key={provider.name}
                          $active={editingConfig.base_url === provider.base_url && editingConfig.model_name === provider.default_model}
                          onClick={() => handleProviderSelect(provider)}
                        >
                          <ProviderName>{provider.name}</ProviderName>
                          <ProviderDesc>{provider.description}</ProviderDesc>
                        </ProviderCard>
                      ))}
                    </ProvidersGrid>
                  </FormSection>

                  <FormSection>
                    <h3>API Key</h3>
                    <input
                      type="password"
                      value={editingConfig.api_key}
                      onChange={(e) => setEditingConfig({ ...editingConfig, api_key: e.target.value })}
                      placeholder="请输入您的API密钥"
                    />
                    {!editingConfig.api_key && (
                      <WarningMessage>
                        <AlertCircle size={14} />
                        <span>未配置API密钥，翻译功能将不可用</span>
                      </WarningMessage>
                    )}
                  </FormSection>

                  <FormRow>
                    <FormSection>
                      <h3>API Base URL</h3>
                      <input
                        type="text"
                        value={editingConfig.base_url}
                        onChange={(e) => setEditingConfig({ ...editingConfig, base_url: e.target.value })}
                      />
                    </FormSection>
                    <FormSection>
                      <h3>模型名称</h3>
                      <input
                        type="text"
                        value={editingConfig.model_name}
                        onChange={(e) => setEditingConfig({ ...editingConfig, model_name: e.target.value })}
                      />
                    </FormSection>
                  </FormRow>

                  <FormRow>
                    <FormSection>
                      <h3>最大Token数</h3>
                      <input
                        type="number"
                        value={editingConfig.max_tokens}
                        onChange={(e) => setEditingConfig({ ...editingConfig, max_tokens: parseInt(e.target.value) || 4096 })}
                      />
                    </FormSection>
                    <FormSection>
                      <h3>温度</h3>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="1"
                        value={editingConfig.temperature}
                        onChange={(e) => setEditingConfig({ ...editingConfig, temperature: parseFloat(e.target.value) || 0.7 })}
                      />
                    </FormSection>
                    <FormSection>
                      <h3>超时时间(秒)</h3>
                      <input
                        type="number"
                        value={editingConfig.timeout}
                        onChange={(e) => setEditingConfig({ ...editingConfig, timeout: parseInt(e.target.value) || 60 })}
                      />
                    </FormSection>
                  </FormRow>

                  <FormActions>
                    {saveMessage && (
                      <SaveMessage $success={saveMessage.includes('已保存')}>
                        {saveMessage.includes('已保存') ? <CheckCircle size={14} /> : <AlertCircle size={14} />}
                        <span>{saveMessage}</span>
                      </SaveMessage>
                    )}
                    <ActionButton onClick={handleTestConfig}>
                      <TestTube size={16} />
                      <span>测试连接</span>
                    </ActionButton>
                    <ActionButton primary onClick={handleSaveConfig}>
                      <Save size={16} />
                      <span>保存配置</span>
                    </ActionButton>
                  </FormActions>

                  {testResult && (
                    <TestResult $success={testResult.success}>
                      {testResult.success ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
                      <span>{testResult.message}</span>
                    </TestResult>
                  )}
                </ConfigForm>
              </ModelConfigContainer>
            )}
          </ModelsSection>
        )}

        {activeTab === 'logs' && (
          <LogsSection>
            <LogViewer />
          </LogsSection>
        )}
      </ContentContainer>
    </SettingsContainer>
  )
}

const SettingsContainer = styled.div`
  height: 100vh;
  background: #1e1e1e;
  color: #d4d4d4;
  display: flex;
  flex-direction: column;
`

const SettingsHeader = styled.header`
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 24px 32px;
  border-bottom: 1px solid #3c3c3c;

  h1 {
    font-size: 24px;
    margin: 0;
  }

  p {
    color: #858585;
    font-size: 14px;
    margin: 4px 0 0 0;
  }
`

const SettingsIcon = styled.div`
  width: 48px;
  height: 48px;
  background: linear-gradient(135deg, #007acc, #005a9e);
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
`

const TabsContainer = styled.div`
  display: flex;
  padding: 0 32px;
  border-bottom: 1px solid #3c3c3c;
`

const Tab = styled.button<{ $active: boolean }>`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  background: transparent;
  border: none;
  color: ${props => props.$active ? '#569cd6' : '#858585'};
  border-bottom: 2px solid ${props => props.$active ? '#569cd6' : 'transparent'};
  cursor: pointer;
  font-size: 14px;
  transition: all 0.2s;

  &:hover {
    color: #d4d4d4;
  }
`

const ContentContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 32px;
`

const MemorySection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
`

const SkillsSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
`

const LogsSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
`

const ModelsSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
`

const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px;
  color: #6b6b6b;

  svg {
    margin-bottom: 16px;
    opacity: 0.5;
  }

  p {
    font-size: 14px;
  }
`

const ModelConfigContainer = styled.div`
  display: flex;
  gap: 24px;
`

const ConfigList = styled.div`
  width: 200px;
  background: #252526;
  border: 1px solid #3c3c3c;
  border-radius: 12px;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
`

const ConfigItem = styled.div<{ $active: boolean }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-radius: 8px;
  cursor: pointer;
  background: ${props => props.$active ? 'rgba(86, 156, 214, 0.15)' : 'transparent'};
  color: ${props => props.$active ? '#569cd6' : '#d4d4d4'};
  transition: background 0.2s;

  &:hover {
    background: ${props => props.$active ? 'rgba(86, 156, 214, 0.2)' : 'rgba(255, 255, 255, 0.05)'};
  }
`

const DeleteButton = styled.button`
  background: transparent;
  border: none;
  color: #858585;
  cursor: pointer;
  padding: 4px;
  border-radius: 4px;

  &:hover {
    color: #ff6b6b;
    background: rgba(255, 107, 107, 0.1);
  }
`

const ConfigForm = styled.div`
  flex: 1;
  background: #252526;
  border: 1px solid #3c3c3c;
  border-radius: 12px;
  padding: 24px;
`

const FormSection = styled.div`
  margin-bottom: 20px;

  h3 {
    font-size: 13px;
    color: #858585;
    margin: 0 0 8px 0;
  }

  input {
    width: 100%;
    padding: 10px 12px;
    background: #1e1e1e;
    border: 1px solid #3c3c3c;
    border-radius: 8px;
    color: #d4d4d4;
    font-size: 14px;

    &:focus {
      outline: none;
      border-color: #569cd6;
    }
  }
`

const FormRow = styled.div`
  display: flex;
  gap: 20px;

  > div {
    flex: 1;
  }
`

const ProvidersGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 12px;
`

const ProviderCard = styled.div<{ $active: boolean }>`
  padding: 12px;
  background: ${props => props.$active ? 'rgba(86, 156, 214, 0.15)' : '#1e1e1e'};
  border: 1px solid ${props => props.$active ? '#569cd6' : '#3c3c3c'};
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: #569cd6;
    background: rgba(86, 156, 214, 0.1);
  }
`

const ProviderName = styled.div`
  font-size: 14px;
  font-weight: 500;
  color: #d4d4d4;
  margin-bottom: 4px;
`

const ProviderDesc = styled.div`
  font-size: 12px;
  color: #858585;
`

const WarningMessage = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  padding: 8px 12px;
  background: rgba(255, 193, 7, 0.1);
  border: 1px solid rgba(255, 193, 7, 0.3);
  border-radius: 6px;
  color: #ffc107;
  font-size: 12px;
`

const FormActions = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 24px;
`

const SaveMessage = styled.div<{ $success: boolean }>`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: ${props => props.$success ? 'rgba(78, 201, 176, 0.1)' : 'rgba(255, 107, 107, 0.1)'};
  border: 1px solid ${props => props.$success ? 'rgba(78, 201, 176, 0.3)' : 'rgba(255, 107, 107, 0.3)'};
  border-radius: 6px;
  color: ${props => props.$success ? '#4ec9b0' : '#ff6b6b'};
  font-size: 13px;
`

const TestResult = styled.div<{ $success: boolean }>`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 16px;
  padding: 12px 16px;
  background: ${props => props.$success ? 'rgba(78, 201, 176, 0.1)' : 'rgba(255, 107, 107, 0.1)'};
  border: 1px solid ${props => props.$success ? 'rgba(78, 201, 176, 0.3)' : 'rgba(255, 107, 107, 0.3)'};
  border-radius: 8px;
  color: ${props => props.$success ? '#4ec9b0' : '#ff6b6b'};
  font-size: 14px;
`

const SectionHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;

  h2 {
    font-size: 18px;
    margin: 0;
  }

  .actions {
    display: flex;
    gap: 12px;
  }
`

const ActionButton = styled.button<{ danger?: boolean; primary?: boolean }>`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: ${props => props.danger ? '#d32f2f' : props.primary ? '#4ec9b0' : '#007acc'};
  border: none;
  border-radius: 6px;
  color: white;
  font-size: 13px;
  cursor: pointer;
  transition: background 0.2s;

  &:hover {
    background: ${props => props.danger ? '#b71c1c' : props.primary ? '#3db8a0' : '#0066b8'};
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`

const MessageBox = styled.div`
  padding: 12px 16px;
  background: rgba(78, 201, 176, 0.1);
  border: 1px solid rgba(78, 201, 176, 0.3);
  border-radius: 8px;
  color: #4ec9b0;
  font-size: 14px;
`

const InfoCard = styled.div`
  background: #252526;
  border: 1px solid #3c3c3c;
  border-radius: 12px;
  padding: 20px;

  h3 {
    font-size: 16px;
    margin: 0 0 12px 0;
    color: #d4d4d4;
  }

  pre {
    background: #1e1e1e;
    padding: 16px;
    border-radius: 8px;
    font-size: 13px;
    color: #ce9178;
    max-height: 300px;
    overflow-y: auto;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .path {
    font-family: 'Consolas', monospace;
    font-size: 13px;
    color: #dcdcaa;
    margin: 8px 0;
  }
`

const SkillsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`

const SkillCard = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #252526;
  border: 1px solid #3c3c3c;
  border-radius: 12px;
  padding: 20px;
`

const SkillInfo = styled.div`
  h3 {
    font-size: 16px;
    margin: 0 0 8px 0;
    color: #d4d4d4;
  }

  p {
    color: #858585;
    font-size: 13px;
    margin: 0 0 12px 0;
  }
`

const Badge = styled.span<{ $enabled: boolean }>`
  display: inline-block;
  padding: 4px 12px;
  background: ${props => props.$enabled ? 'rgba(78, 201, 176, 0.1)' : 'rgba(255, 193, 7, 0.1)'};
  color: ${props => props.$enabled ? '#4ec9b0' : '#ffc107'};
  border-radius: 12px;
  font-size: 12px;
`

const SkillActions = styled.div`
  button {
    padding: 8px 16px;
    background: #007acc;
    border: none;
    border-radius: 6px;
    color: white;
    font-size: 13px;
    cursor: pointer;

    &:hover {
      background: #0066b8;
    }

    &:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  }
`
