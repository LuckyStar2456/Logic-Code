import axios, { type AxiosError } from 'axios'
import type {
  FileContent,
  ModelConfigRequest,
  TranslationRequest,
  APIResponse,
  ProjectSelectResponse,
  MemoryContext,
  Skill,
  ChatMessage,
} from '../types'

const API_BASE_URL = '/api'

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const errorMessage = error.response?.data || error.message
    console.error('API Error:', errorMessage)
    
    const statusCode = error.response?.status
    
    if (statusCode === 403) {
      throw new Error('访问被拒绝：权限不足或路径无效')
    } else if (statusCode === 404) {
      throw new Error('资源未找到')
    } else if (statusCode === 413) {
      throw new Error('文件过大，无法处理')
    } else if (statusCode !== undefined && statusCode >= 500) {
      throw new Error('服务器错误，请稍后重试')
    }
    
    throw error
  }
)

export const fileAPI = {
  getContent: async (projectPath: string, filePath: string): Promise<APIResponse<FileContent>> => {
    const response = await apiClient.get<APIResponse<FileContent>>(
      '/file/content',
      { params: { project_path: projectPath, file_path: filePath } }
    )
    return response.data
  },

  save: async (projectPath: string, filePath: string, content: string): Promise<APIResponse> => {
    const response = await apiClient.post<APIResponse>(
      '/file/save',
      { path: filePath, content },
      { params: { project_path: projectPath } }
    )
    return response.data
  },
}

export const logicAPI = {
  getContent: async (projectPath: string, filePath: string): Promise<APIResponse<{ content: string; generated: boolean }>> => {
    const response = await apiClient.get<APIResponse<{ content: string; generated: boolean }>>(
      '/logic/content',
      { params: { project_path: projectPath, file_path: filePath } }
    )
    return response.data
  },

  save: async (projectPath: string, filePath: string, content: string): Promise<APIResponse> => {
    const response = await apiClient.post<APIResponse>(
      '/logic/save',
      { path: filePath, content },
      { params: { project_path: projectPath } }
    )
    return response.data
  },
}

export const chatAPI = {
  sendMessage: async (projectPath: string, message: string, modelName?: string): Promise<APIResponse<{ response: string }>> => {
    const response = await apiClient.post<APIResponse<{ response: string }>>(
      '/chat',
      { message, project_path: projectPath, model_name: modelName }
    )
    return response.data
  },

  getMessages: async (projectPath: string): Promise<APIResponse<ChatMessage[]>> => {
    const response = await apiClient.get<APIResponse<ChatMessage[]>>(
      '/chat/history',
      { params: { project_path: projectPath } }
    )
    return response.data
  },
}

export const memoryAPI = {
  getContext: async (projectPath: string): Promise<APIResponse<{ context: MemoryContext }>> => {
    const response = await apiClient.get<APIResponse<{ context: MemoryContext }>>(
      '/memory/context',
      { params: { project_path: projectPath } }
    )
    return response.data
  },

  clear: async (projectPath: string): Promise<APIResponse> => {
    const response = await apiClient.post<APIResponse>(
      '/memory/clear',
      {},
      { params: { project_path: projectPath } }
    )
    return response.data
  },
}

export const skillsAPI = {
  list: async (projectPath: string): Promise<APIResponse<{ skills: Skill[] }>> => {
    const response = await apiClient.get<APIResponse<{ skills: Skill[] }>>(
      '/skills/list',
      { params: { project_path: projectPath } }
    )
    return response.data
  },

  execute: async (projectPath: string, skillId: string, action: string, params?: Record<string, any>): Promise<APIResponse<{ result: any }>> => {
    const response = await apiClient.post<APIResponse<{ result: any }>>(
      '/skills/execute',
      { skill_id: skillId, action, params: { ...params, project_path: projectPath } },
      { params: { project_path: projectPath } }
    )
    return response.data
  },
}

export const modelAPI = {
  add: async (config: ModelConfigRequest): Promise<APIResponse> => {
    const response = await apiClient.post<APIResponse>(
      '/model/add',
      config
    )
    return response.data
  },

  list: async (): Promise<APIResponse<{ models: any[] }>> => {
    const response = await apiClient.get<APIResponse<{ models: any[] }>>(
      '/model/list'
    )
    return response.data
  },

  translate: async (request: TranslationRequest): Promise<APIResponse<{ result: string }>> => {
    const response = await apiClient.post<APIResponse<{ result: string }>>(
      '/translate',
      request
    )
    return response.data
  },
}

export const projectAPI = {
  select: async (path: string): Promise<APIResponse<ProjectSelectResponse>> => {
    if (!path || !path.trim()) {
      throw new Error('请提供有效的项目路径')
    }
    
    const response = await apiClient.post<APIResponse<ProjectSelectResponse>>(
      '/project/select',
      { path: path.trim() }
    )
    return response.data
  },

  getFiles: async (projectPath: string): Promise<APIResponse<{ files: string[] }>> => {
    const response = await apiClient.get<APIResponse<{ files: string[] }>>(
      '/project/files',
      { params: { project_path: projectPath } }
    )
    return response.data
  },

  checkIntegrity: async (projectPath: string): Promise<APIResponse<{ needs_repair: boolean; integrity: any }>> => {
    const response = await apiClient.get<APIResponse<{ needs_repair: boolean; integrity: any }>>(
      '/project/integrity',
      { params: { project_path: projectPath } }
    )
    return response.data
  },

  repair: async (projectPath: string): Promise<APIResponse> => {
    const response = await apiClient.post<APIResponse>(
      '/project/repair',
      {},
      { params: { project_path: projectPath } }
    )
    return response.data
  },

  generateAll: async (projectPath: string): Promise<APIResponse> => {
    const response = await apiClient.post<APIResponse>(
      '/project/generate-all',
      {},
      { params: { project_path: projectPath } }
    )
    return response.data
  },
}

export const mcpAPI = {
  listTools: async (projectPath: string): Promise<APIResponse<{ tools: any[] }>> => {
    const response = await apiClient.get<APIResponse<{ tools: any[] }>>(
      '/mcp/tools',
      { params: { project_path: projectPath } }
    )
    return response.data
  },

  executeTool: async (projectPath: string, toolName: string, params?: Record<string, any>): Promise<APIResponse<{ result: any }>> => {
    const response = await apiClient.post<APIResponse<{ result: any }>>(
      '/mcp/execute',
      params || {},
      { params: { project_path: projectPath, tool_name: toolName } }
    )
    return response.data
  },
}

export const healthAPI = {
  check: async (): Promise<APIResponse<{ status: string; version: string; active_projects: number; models_configured: number }>> => {
    const response = await apiClient.get<APIResponse<{ status: string; version: string; active_projects: number; models_configured: number }>>(
      '/health'
    )
    return response.data
  },
}

export const languagesAPI = {
  getSupported: async (): Promise<APIResponse<{ languages: string[] }>> => {
    const response = await apiClient.get<APIResponse<{ languages: string[] }>>(
      '/languages'
    )
    return response.data
  },
}

export { apiClient }
export type { APIResponse, ProjectSelectResponse, MemoryContext, Skill, ChatMessage }
