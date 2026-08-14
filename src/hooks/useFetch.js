import { useState, useEffect, useCallback } from 'react'
import { getApiErrorMessage } from '../lib/utils'

export function useFetch(fetchFn, deps = [], immediate = true) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(immediate)
  const [error, setError] = useState(null)

  const execute = useCallback(async (...args) => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetchFn(...args)
      setData(res.data)
      return res.data
    } catch (err) {
      const msg = getApiErrorMessage(err)
      setError(msg)
      console.error('useFetch error:', err) // Log error for debugging
      throw err
    } finally {
      setLoading(false)
    }
  }, [fetchFn])

  useEffect(() => {
    if (immediate) {
      execute().catch((err) => {
        console.error('useFetch initial fetch error:', err) // Don't swallow errors
      })
    }
  }, deps)

  return { data, loading, error, execute, setData }
}
