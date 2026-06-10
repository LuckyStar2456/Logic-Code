import { useState, useCallback, useEffect } from 'react'

interface APIKeyStatus {
  hasApiKey: boolean
  configName: string | null
  loading: boolean
}

export const useAPIKeyChecker = () => {
  const [status, setStatus] = useState<APIKeyStatus>({
    hasApiKey: false,
    configName: null,
    loading: true
  })

  const checkAPIKey = useCallback(async () => {
    setStatus(prev => ({ ...prev, loading: true }))
    try {
      const response = await fetch('/api/model/check-api-key')
      const data = await response.json()
      if (data.success) {
        setStatus({
          hasApiKey: data.has_api_key,
          configName: data.config_name,
          loading: false
        })
      }
    } catch (error) {
      console.error('Error checking API key:', error)
      setStatus(prev => ({ ...prev, loading: false }))
    }
  }, [])

  useEffect(() => {
    checkAPIKey()
  }, [checkAPIKey])

  const refresh = useCallback(() => {
    checkAPIKey()
  }, [checkAPIKey])

  return {
    ...status,
    refresh
  }
}

export default useAPIKeyChecker