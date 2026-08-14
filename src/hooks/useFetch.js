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
      // Handle case where API returns data directly or in res.data
      const responseData = res?.data || res
      setData(responseData)
      return responseData
    } catch (err) {
      const msg = getApiErrorMessage(err)
      setError(msg)
      console.error('useFetch error:', err, 'Full error:', err)
      throw err
    } finally {
      setLoading(false)
    }
  }, [fetchFn])

  useEffect(() => {
    if (immediate) {
      execute().catch((err) => {
        console.error('useFetch initial fetch error:', err)
      })
    }
  }, deps)

  return { data, loading, error, execute, setData }
}
