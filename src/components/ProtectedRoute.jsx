import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import LoadingSpinner from './LoadingSpinner'

export default function ProtectedRoute({ children, requiredRole }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <LoadingSpinner size="xl" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  // Critical fix: Handle case where user exists but has no workspace_id
  // Previously this could cause infinite redirect loops or blank screens
  if (!user.workspace_id && window.location.pathname !== '/') {
    return <Navigate to="/" replace />
  }

  if (requiredRole && user.role !== requiredRole && user.role !== 'admin') {
    return <Navigate to="/" replace />
  }

  return children
}
