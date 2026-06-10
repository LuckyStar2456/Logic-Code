import { useMemo, useCallback, useRef, useEffect } from 'react'

export function useDebounce<T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): (...args: Parameters<T>) => void {
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)
  const callbackRef = useRef(callback)

  useEffect(() => {
    callbackRef.current = callback
  }, [callback])

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  return useCallback((...args: Parameters<T>) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    timeoutRef.current = setTimeout(() => {
      callbackRef.current(...args)
    }, delay)
  }, [delay])
}

export function useThrottle<T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): (...args: Parameters<T>) => void {
  const lastRun = useRef(Date.now())
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)
  const callbackRef = useRef(callback)

  useEffect(() => {
    callbackRef.current = callback
  }, [callback])

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  return useCallback((...args: Parameters<T>) => {
    const now = Date.now()
    const timeSinceLastRun = now - lastRun.current

    if (timeSinceLastRun >= delay) {
      lastRun.current = now
      callbackRef.current(...args)
    } else {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
      timeoutRef.current = setTimeout(() => {
        lastRun.current = Date.now()
        callbackRef.current(...args)
      }, delay - timeSinceLastRun)
    }
  }, [delay])
}

export function useMemoizedCallback<T extends (...args: any[]) => any>(
  callback: T,
  deps: React.DependencyList
): T {
  return useMemo(() => {
    return (...args: Parameters<T>) => callback(...args)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps) as T
}

export function useCache<T>(
  compute: () => T,
  deps: React.DependencyList,
  key: string = 'default'
): T {
  const cacheRef = useRef<Map<string, T>>(new Map())
  const depsRef = useRef<React.DependencyList>([])

  const depsChanged = deps.some((dep, index) => dep !== depsRef.current[index])

  if (depsChanged) {
    depsRef.current = deps
    const result = compute()
    cacheRef.current.set(key, result)
    return result
  }

  const cached = cacheRef.current.get(key)
  if (cached !== undefined) {
    return cached
  }

  const result = compute()
  cacheRef.current.set(key, result)
  return result
}
