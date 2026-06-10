export interface ProjectInfo {
  path: string
}

export interface FileContent {
  path: string
  content: string
}

export interface ModelConfigRequest {
  name: string
  api_key: string
  base_url: string
  model_name: string
  max_tokens?: number
  temperature?: number
  timeout?: number
}

export interface TranslationRequest {
  code: string
  language?: string
  model_name?: string
  project_path?: string
}

export interface ChatRequest {
  message: string
  project_path: string
  model_name?: string
}

export interface SkillExecutionRequest {
  skill_id: string
  action: string
  params?: Record<string, any>
}

export type APIResponse<T = {}> = {
  success: boolean
  message?: string
  error?: string
} & T

export interface ProjectSelectResponse {
  success: boolean
  message: string
  path: string
  file_count: number
  memory_integrity: {
    is_complete: boolean
    missing_files: string[]
    incomplete_files: string[]
  }
  skills_available: number
  mcp_tools: number
}

export interface FileNode {
  name: string
  path: string
  isDirectory: boolean
  children?: FileNode[]
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  timestamp?: string
}

export interface MemoryContext {
  project_path: string
  project_summary?: string
  key_insights: Array<{
    text: string
    timestamp: string
  }>
  files_analyzed: string[]
  conversations?: {
    sessions: Array<{
      session_id: string
      started_at: string
      messages: ChatMessage[]
    }>
    current_session_id: string
  }
}

export interface Skill {
  id: string
  info: {
    name: string
    description: string
    version: string
    author?: string
    category: string
    entry_point: string
    enabled: boolean
  }
  enabled: boolean
}

export interface MCPTool {
  name: string
  description: string
  input_schema: {
    type: string
    properties: Record<string, any>
    required?: string[]
  }
}
