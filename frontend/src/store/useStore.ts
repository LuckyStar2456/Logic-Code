import { create } from 'zustand'
import type { FileNode, ChatMessage, MemoryContext, Skill } from '../types'

interface ProjectState {
  projectPath: string
  files: FileNode[]
  selectedFile: string
  setProjectPath: (path: string) => void
  setFiles: (files: FileNode[]) => void
  setSelectedFile: (file: string) => void
}

interface ChatState {
  messages: ChatMessage[]
  isChatOpen: boolean
  addMessage: (message: ChatMessage) => void
  setMessages: (messages: ChatMessage[]) => void
  toggleChat: () => void
  clearMessages: () => void
}

interface MemoryState {
  context: MemoryContext | null
  setContext: (context: MemoryContext | null) => void
}

interface SkillState {
  skills: Skill[]
  setSkills: (skills: Skill[]) => void
  toggleSkill: (skillId: string) => void
}

interface UIState {
  isLoading: boolean
  loadingMessage: string
  showLogicPanel: boolean
  sidebarCollapsed: boolean
  setLoading: (loading: boolean, message?: string) => void
  toggleLogicPanel: () => void
  toggleSidebar: () => void
}

interface ErrorState {
  error: Error | null
  setError: (error: Error | null) => void
}

interface AppStore extends ProjectState, ChatState, MemoryState, SkillState, UIState, ErrorState {}

export const useStore = create<AppStore>((set) => ({
  projectPath: '',
  files: [],
  selectedFile: '',
  
  setProjectPath: (path) => set({ projectPath: path }),
  setFiles: (files) => set({ files }),
  setSelectedFile: (file) => set({ selectedFile: file }),

  messages: [],
  isChatOpen: false,
  
  addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
  setMessages: (messages) => set({ messages }),
  toggleChat: () => set((state) => ({ isChatOpen: !state.isChatOpen })),
  clearMessages: () => set({ messages: [] }),

  context: null,
  setContext: (context) => set({ context }),

  skills: [],
  setSkills: (skills) => set({ skills }),
  toggleSkill: (skillId) => set((state) => ({
    skills: state.skills.map((skill) =>
      skill.id === skillId ? { ...skill, enabled: !skill.enabled } : skill
    ),
  })),

  isLoading: false,
  loadingMessage: '',
  showLogicPanel: true,
  sidebarCollapsed: false,
  
  setLoading: (loading, message = '') => set({ isLoading: loading, loadingMessage: message }),
  toggleLogicPanel: () => set((state) => ({ showLogicPanel: !state.showLogicPanel })),
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

  error: null,
  setError: (error) => set({ error }),
}))