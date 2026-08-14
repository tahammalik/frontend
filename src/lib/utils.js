import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

export function formatDate(dateString) {
  if (!dateString) return '—'
  const date = new Date(dateString)
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

export function formatDateTime(dateString) {
  if (!dateString) return '—'
  const date = new Date(dateString)
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function getStatusColor(status) {
  const map = {
    pending: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    in_progress: 'bg-blue-50 text-blue-700 ring-blue-600/20',
    review: 'bg-purple-50 text-purple-700 ring-purple-600/20',
    completed: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    done: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    planning: 'bg-slate-50 text-slate-700 ring-slate-600/20',
    active: 'bg-blue-50 text-blue-700 ring-blue-600/20',
    on_hold: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    archived: 'bg-gray-50 text-gray-700 ring-gray-600/20',
  }
  return map[status?.toLowerCase()] || 'bg-slate-50 text-slate-700 ring-slate-600/20'
}

export function getRoleColor(role) {
  const map = {
    admin: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    manager: 'bg-primary-50 text-primary-700 ring-primary-600/20',
    user: 'bg-slate-50 text-slate-700 ring-slate-600/20',
  }
  return map[role?.toLowerCase()] || 'bg-slate-50 text-slate-700 ring-slate-600/20'
}

// Extract a readable error message from FastAPI/Pydantic errors
export function getApiErrorMessage(err, fallback = 'Something went wrong') {
  const detail = err?.response?.data?.detail

  // FastAPI returns detail as a string for simple errors
  if (typeof detail === 'string') return detail

  // Pydantic validation errors return detail as an array of objects
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((d) => d.msg).join(', ')
  }

  // Single object error (rare)
  if (typeof detail === 'object' && detail?.msg) return detail.msg

  // Fallback to Axios error message
  return err?.message || fallback
}
