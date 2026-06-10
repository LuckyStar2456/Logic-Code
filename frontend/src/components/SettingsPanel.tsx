import { useState, useEffect } from 'react'
import styled from 'styled-components'
import { X, Database, Wrench, RefreshCw, Trash2, FileText, Plus, Trash, TestTube, Save, CheckCircle, AlertCircle } from 'lucide-react'
import type { MemoryContext, Skill } from '../types'
import LogViewer from './LogViewer'

interface SettingsPanelProps {
  isOpen: boolean
  onClose: () => void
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

export const SettingsPanel = ({ isOpen, onClose, projectPath }: SettingsPanelProps) => {
  const [activeTab, setActiveTab] = useState<'memory' | 'skills' | 'logs' | 'models'>('models')
  const [modelConfigs, setModelConfigs] = useState<Record<string, ModelConfig>>({})
  const [providers, setProviders] = useState<Provider[]>([])
  const [selectedConfig, setSelectedConfig] = useState<string>('')
  const [editingConfig, setEditingConfig] = useState<ModelConfig | null>(null)
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)
  const [saveMessage, setSaveMessage] = useState('')
  const [memoryData, setMemoryData] = useState<MemoryContext | null>(null)
  const [skills, setSkills] = useState<Skill[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isOpen) {
      if (projectPath) {
        loadMemoryContext()
        loadSkills()
      }
      loadModelConfigs()
      loadProviders()
    }
  }, [isOpen, projectPath])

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

    try {
      const response = await fetch(`/api/model/config?name=${encodeURIComponent(name)}`, {
        method: 'DELETE'
      })
      const data = await response.json()
      if (data.success) {
        await loadModelConfigs()
        if (selectedConfig === name) {
          const remainingConfigs = Object.keys(modelConfigs).filter(n => n !== name)
          if (remainingConfigs.length > 0) {
            setSelectedConfig(remainingConfigs[0])
            setEditingConfig(modelConfigs[remainingConfigs[0]])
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

  const handleCheckIntegrity = async () => {
    if (!projectPath) return
    
    setLoading(true)
    try {
      const response = await fetch(`/api/project/integrity?project_path=${encodeURIComponent(projectPath)}`)
      const data = await response.json()
      if (data.success) {
        if (data.needs_repair) {
          if (confirm('检测到记忆数据损坏，是否修复？')) {
            const repairResponse = await fetch(`/api/project/repair?project_path=${encodeURIComponent(projectPath)}`, {
              method: 'POST'
            })
            const repairData = await repairResponse.json()
            if (repairData.success) {
              alert('修复成功')
              await loadMemoryContext()
            } else {
              alert(`修复失败: ${repairData.message}`)
            }
          }
        } else {
          alert('记忆数据完整')
        }
      }
    } catch (error) {
      console.error('Error checking integrity:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleClearMemory = async () => {
    if (!projectPath) return
    
    if (confirm('确定要清除所有记忆数据吗？此操作不可撤销。')) {
      try {
        const response = await fetch(`/api/memory/clear?project_path=${encodeURIComponent(projectPath)}`, {
          method: 'POST'
        })
        const data = await response.json()
        if (data.success) {
          setMemoryData(null)
          alert('记忆已清除')
        }
      } catch (error) {
        console.error('Error clearing memory:', error)
      }
    }
  }

  const handleExecuteSkill = async (skillId: string, action: string) => {
    try {
      const response = await fetch('/api/skills/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skill_id: skillId,
          action,
          params: { project_path: projectPath }
        })
      })
      const data = await response.json()
      if (data.success) {
        console.log('Skill executed:', data.result)
        alert('技能执行成功')
      } else {
        alert(`执行失败: ${data.message}`)
      }
    } catch (error) {
      console.error('Error executing skill:', error)
    }
  }

  if (!isOpen) return null

  return (
    <PanelContainer>
      <PanelHeader>
        <span>设置</span>
        <CloseButton onClick={onClose}>
          <X size={16} />
        </CloseButton>
      </PanelHeader>

      <TabsContainer>
        <Tab $active={activeTab === 'memory'} onClick={() => setActiveTab('memory')}>
          <Database size={16} />
          <span>记忆管理</span>
        </Tab>
        <Tab $active={activeTab === 'skills'} onClick={() => setActiveTab('skills')}>
          <Wrench size={16} />
          <span>技能管理</span>
        </Tab>
        <Tab $active={activeTab === 'models'} onClick={() => setActiveTab('models')}>
          <SettingsIcon />
          <span>模型配置</span>
        </Tab>
        <Tab $active={activeTab === 'logs'} onClick={() => setActiveTab('logs')}>
          <FileText size={16} />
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
                  <RefreshCw size={14} />
                  <span>检查完整性</span>
                </ActionButton>
                <ActionButton $danger onClick={handleClearMemory}>
                  <Trash2 size={14} />
                  <span>清除记忆</span>
                </ActionButton>
              </div>
            </SectionHeader>

            {memoryData ? (
              <MemoryInfo>
                <InfoRow>
                  <span className="label">项目路径:</span>
                  <span className="value">{memoryData.project_path || '未设置'}</span>
                </InfoRow>
                <InfoRow>
                  <span className="label">分析文件:</span>
                  <span className="value">{memoryData.files_analyzed?.length || 0} 个文件</span>
                </InfoRow>
                <InfoRow>
                  <span className="label">关键洞察:</span>
                  <span className="value">{memoryData.key_insights?.length || 0} 条</span>
                </InfoRow>
                <InfoRow>
                  <span className="label">会话数:</span>
                  <span className="value">{memoryData.conversations?.sessions?.length || 0} 个</span>
                </InfoRow>
              </MemoryInfo>
            ) : (
              <EmptyState>
                <Database size={48} />
                <p>暂无记忆数据</p>
              </EmptyState>
            )}
          </MemorySection>
        )}

        {activeTab === 'skills' && (
          <SkillsSection>
            <SectionHeader>
              <h2>技能管理</h2>
            </SectionHeader>

            <SkillsList>
              {skills.map((skill) => (
                <SkillCard key={skill.id}>
                  <SkillInfo>
                    <h3>{skill.info?.name || skill.id}</h3>
                    <p>{skill.info?.description || '无描述'}</p>
                    <SkillTags>
                      <span className="tag category">{skill.info?.category || '未分类'}</span>
                      <span className="tag version">{skill.info?.version || '1.0.0'}</span>
                      <StatusBadge $enabled={skill.enabled}>
                        {skill.enabled ? '已启用' : '已禁用'}
                      </StatusBadge>
                    </SkillTags>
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
                <Plus size={14} />
                <span>添加配置</span>
              </ActionButton>
            </SectionHeader>

            {!editingConfig && (
              <EmptyState>
                <SettingsIconLarge />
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
                          <Trash size={12} />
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
                        <AlertCircle size={12} />
                        <span>未配置API密钥，AI功能将不可用</span>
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
                        {saveMessage.includes('已保存') ? <CheckCircle size={12} /> : <AlertCircle size={12} />}
                        <span>{saveMessage}</span>
                      </SaveMessage>
                    )}
                    <ActionButton onClick={handleTestConfig}>
                      <TestTube size={14} />
                      <span>测试连接</span>
                    </ActionButton>
                    <ActionButton $primary onClick={handleSaveConfig}>
                      <Save size={14} />
                      <span>保存配置</span>
                    </ActionButton>
                  </FormActions>

                  {testResult && (
                    <TestResult $success={testResult.success}>
                      {testResult.success ? <CheckCircle size={14} /> : <AlertCircle size={14} />}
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
    </PanelContainer>
  )
}

const SettingsIcon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  background: #569cd6;
  border-radius: 4px;
  color: white;
  font-size: 10px;
`

const SettingsIconLarge = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  background: #569cd6;
  border-radius: 12px;
  color: white;
  font-size: 24px;
`

const PanelContainer = styled.div`
  position: fixed;
  right: 0;
  top: 0;
  bottom: 0;
  width: 700px;
  max-width: 90vw;
  background: #1e1e1e;
  border-left: 1px solid #3c3c3c;
  display: flex;
  flex-direction: column;
  z-index: 100;
  box-shadow: -5px 0 30px rgba(0, 0, 0, 0.5);
`

const PanelHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: #2d2d30;
  border-bottom: 1px solid #3c3c3c;
  color: #569cd6;
  font-size: 15px;
`

const CloseButton = styled.button`
  background: transparent;
  border: none;
  color: #858585;
  cursor: pointer;
  padding: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: all 0.2s;
  
  &:hover {
    color: #d4d4d4;
    background: rgba(255, 255, 255, 0.1);
  }
`

const TabsContainer = styled.div`
  display: flex;
  padding: 0 16px;
  border-bottom: 1px solid #3c3c3c;
`

const Tab = styled.button<{ $active: boolean }>`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 20px;
  background: transparent;
  border: none;
  color: ${props => props.$active ? '#569cd6' : '#858585'};
  border-bottom: 2px solid ${props => props.$active ? '#569cd6' : 'transparent'};
  cursor: pointer;
  font-size: 13px;
  transition: all 0.2s;

  &:hover {
    color: #d4d4d4;
  }
`

const ContentContainer = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 24px;
`

const MemorySection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`

const SkillsSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`

const LogsSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`

const ModelsSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`

const SectionHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;

  h2 {
    font-size: 16px;
    margin: 0;
  }

  .actions {
    display: flex;
    gap: 8px;
  }
`

const ActionButton = styled.button<{ $danger?: boolean; $primary?: boolean }>`
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  background: ${props => props.$danger ? '#d32f2f' : props.$primary ? '#4ec9b0' : '#007acc'};
  border: none;
  border-radius: 4px;
  color: white;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    opacity: 0.9;
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`

const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
  color: #6b6b6b;

  svg {
    margin-bottom: 12px;
    opacity: 0.5;
  }

  p {
    font-size: 13px;
  }
`

const MemoryInfo = styled.div`
  background: #252526;
  border: 1px solid #3c3c3c;
  border-radius: 8px;
  padding: 16px;
`

const InfoRow = styled.div`
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid #3c3c3c;

  &:last-child {
    border-bottom: none;
  }

  .label {
    color: #858585;
    font-size: 13px;
  }

  .value {
    color: #d4d4d4;
    font-size: 13px;
  }
`

const SkillsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`

const SkillCard = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  background: #252526;
  border: 1px solid #3c3c3c;
  border-radius: 8px;
`

const SkillInfo = styled.div`
  flex: 1;

  h3 {
    margin: 0 0 4px 0;
    font-size: 14px;
    color: #d4d4d4;
  }

  p {
    margin: 0 0 8px 0;
    font-size: 12px;
    color: #858585;
  }
`

const SkillTags = styled.div`
  display: flex;
  gap: 8px;
  flex-wrap: wrap;

  .tag {
    padding: 2px 8px;
    border-radius: 4px;
    font-size: 11px;
    
    &.category {
      background: rgba(86, 156, 214, 0.15);
      color: #569cd6;
    }
    
    &.version {
      background: rgba(100, 100, 100, 0.2);
      color: #858585;
    }
  }
`

const StatusBadge = styled.span<{ $enabled: boolean }>`
  display: inline-block;
  padding: 2px 8px;
  background: ${props => props.$enabled ? 'rgba(78, 201, 176, 0.1)' : 'rgba(255, 193, 7, 0.1)'};
  color: ${props => props.$enabled ? '#4ec9b0' : '#ffc107'};
  border-radius: 10px;
  font-size: 11px;
`

const SkillActions = styled.div`
  button {
    padding: 6px 12px;
    background: #007acc;
    border: none;
    border-radius: 4px;
    color: white;
    font-size: 12px;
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

const ModelConfigContainer = styled.div`
  display: flex;
  gap: 16px;
`

const ConfigList = styled.div`
  width: 160px;
  background: #252526;
  border: 1px solid #3c3c3c;
  border-radius: 8px;
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 3px;
`

const ConfigItem = styled.div<{ $active: boolean }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
  border-radius: 6px;
  cursor: pointer;
  background: ${props => props.$active ? 'rgba(86, 156, 214, 0.15)' : 'transparent'};
  color: ${props => props.$active ? '#569cd6' : '#d4d4d4'};
  font-size: 12px;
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
  padding: 2px;
  border-radius: 3px;

  &:hover {
    color: #ff6b6b;
    background: rgba(255, 107, 107, 0.1);
  }
`

const ConfigForm = styled.div`
  flex: 1;
  background: #252526;
  border: 1px solid #3c3c3c;
  border-radius: 8px;
  padding: 20px;
`

const FormSection = styled.div`
  margin-bottom: 16px;

  h3 {
    font-size: 12px;
    color: #858585;
    margin: 0 0 6px 0;
  }

  input {
    width: 100%;
    padding: 8px 10px;
    background: #1e1e1e;
    border: 1px solid #3c3c3c;
    border-radius: 6px;
    color: #d4d4d4;
    font-size: 13px;

    &:focus {
      outline: none;
      border-color: #569cd6;
    }
  }
`

const FormRow = styled.div`
  display: flex;
  gap: 16px;

  > div {
    flex: 1;
  }
`

const ProvidersGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 10px;
`

const ProviderCard = styled.div<{ $active: boolean }>`
  padding: 10px;
  background: ${props => props.$active ? 'rgba(86, 156, 214, 0.15)' : '#1e1e1e'};
  border: 1px solid ${props => props.$active ? '#569cd6' : '#3c3c3c'};
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: #569cd6;
    background: rgba(86, 156, 214, 0.1);
  }
`

const ProviderName = styled.div`
  font-size: 13px;
  font-weight: 500;
  color: #d4d4d4;
  margin-bottom: 3px;
`

const ProviderDesc = styled.div`
  font-size: 11px;
  color: #858585;
`

const WarningMessage = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 6px;
  padding: 6px 10px;
  background: rgba(255, 193, 7, 0.1);
  border: 1px solid rgba(255, 193, 7, 0.3);
  border-radius: 4px;
  color: #ffc107;
  font-size: 11px;
`

const FormActions = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 20px;
`

const SaveMessage = styled.div<{ $success: boolean }>`
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 6px 10px;
  background: ${props => props.$success ? 'rgba(78, 201, 176, 0.1)' : 'rgba(255, 107, 107, 0.1)'};
  border: 1px solid ${props => props.$success ? 'rgba(78, 201, 176, 0.3)' : 'rgba(255, 107, 107, 0.3)'};
  border-radius: 4px;
  color: ${props => props.$success ? '#4ec9b0' : '#ff6b6b'};
  font-size: 12px;
`

const TestResult = styled.div<{ $success: boolean }>`
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 12px;
  padding: 10px 14px;
  background: ${props => props.$success ? 'rgba(78, 201, 176, 0.1)' : 'rgba(255, 107, 107, 0.1)'};
  border: 1px solid ${props => props.$success ? 'rgba(78, 201, 176, 0.3)' : 'rgba(255, 107, 107, 0.3)'};
  border-radius: 6px;
  color: ${props => props.$success ? '#4ec9b0' : '#ff6b6b'};
  font-size: 13px;
`

export default SettingsPanel