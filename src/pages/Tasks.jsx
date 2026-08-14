import { useState } from 'react'
import { Plus, User, Clock, Shield, Edit3, Trash2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks/useFetch'
import { taskApi, teamApi } from '../lib/api'
import { formatDate, getStatusColor, getApiErrorMessage } from '../lib/utils'
import PageHeader from '../components/PageHeader'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'
import { useToast } from '../hooks/useToast'
import Toast from '../components/Toast'

const FILTERS = ['all', 'pending', 'in_progress', 'review', 'completed']

export default function Tasks() {
  const { user, canManage } = useAuth()
  const { toasts, addToast, removeToast } = useToast()
  const [filter, setFilter] = useState('all')
  const [showCreate, setShowCreate] = useState(false)
  const [showEdit, setShowEdit] = useState(false)
  const [selectedTask, setSelectedTask] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [createForm, setCreateForm] = useState({
    title: '', description: '', status: 'pending', dead_line: '', team_id: '', assign_to: '',
  })
  const [editForm, setEditForm] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const {
    data: tasks,
    loading,
    error: tasksError,
    execute: fetchTasks,
    setData: setTasks,
  } = useFetch(taskApi.list, [], true)

  const { 
    data: teams,
    error: teamsError,
  } = useFetch(teamApi.list, [], true)

  // Handle API errors gracefully - show error UI instead of blank screen
  const hasError = tasksError || teamsError
  
  if (hasError && !loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <PageHeader title="Tasks" description="Manage your team tasks" />
        <EmptyState 
          title="Unable to load tasks" 
          description={tasksError || teamsError || "An error occurred"}
        />
        <div className="text-center">
          <button onClick={() => window.location.reload()} className="btn-primary">
            Refresh Page
          </button>
        </div>
        <Toast toasts={toasts} onRemove={removeToast} />
      </div>
    )
  }

  // Ensure tasks is always an array for rendering (handles empty array from API)
  const tasksArray = Array.isArray(tasks) ? tasks : []

  const filteredTasks = filter === 'all'
    ? tasksArray
    : tasksArray.filter((t) => t.status === filter)

  const handleCreate = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = await taskApi.create(createForm)
      const newTask = res?.data || res
      setTasks((prev) => [...(prev || []), newTask])
      addToast('Task created successfully', 'success')
      setShowCreate(false)
      setCreateForm({ title: '', description: '', status: 'pending', dead_line: '', team_id: '', assign_to: '' })
    } catch (err) {
      addToast(getApiErrorMessage(err, 'Failed to create task'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    if (!selectedTask) return
    setSubmitting(true)
    try {
      const res = await taskApi.update(selectedTask.id, editForm)
      const updatedTask = res?.data || res
      setTasks((prev) => prev.map((t) => (t.id === selectedTask.id ? updatedTask : t)))
      addToast('Task updated successfully', 'success')
      setShowEdit(false)
      setSelectedTask(null)
    } catch (err) {
      addToast(getApiErrorMessage(err, 'Failed to update task'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setSubmitting(true)
    try {
      await taskApi.delete(deleteTarget.id)
      setTasks((prev) => prev.filter((t) => t.id !== deleteTarget.id))
      addToast('Task deleted successfully', 'success')
      setDeleteTarget(null)
    } catch (err) {
      addToast(getApiErrorMessage(err, 'Failed to delete task'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const openEdit = (task) => {
    setSelectedTask(task)
    setEditForm({
      title: task.title,
      description: task.description || '',
      status: task.status,
      deadline: task.deadline ? task.deadline.split('T')[0] : '',
    })
    setShowEdit(true)
  }

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <LoadingSpinner size="xl" />
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Tasks"
        description="Manage and track task assignments"
        action={
          canManage && (
            <button onClick={() => setShowCreate(true)} className="btn-primary">
              <Plus className="h-4 w-4" />
              New Task
            </button>
          )
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors capitalize ${
              filter === f
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {f.replace('_', ' ')}
          </button>
        ))}
      </div>

      {filteredTasks.length === 0 ? (
        <EmptyState
          title="No tasks found"
          description="Create your first task to start tracking work."
          action={
            canManage && (
              <button onClick={() => setShowCreate(true)} className="btn-primary">
                <Plus className="h-4 w-4" />
                New Task
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filteredTasks.map((task) => (
            <div
              key={task.id}
              className={`card p-5 transition-all hover:shadow-md border-l-4 ${
                task.status === 'completed'
                  ? 'border-l-emerald-500'
                  : task.status === 'in_progress'
                  ? 'border-l-amber-500'
                  : task.status === 'review'
                  ? 'border-l-blue-500'
                  : 'border-l-slate-300'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-1.5 h-2.5 w-2.5 rounded-full ${
                      task.status === 'completed'
                        ? 'bg-emerald-500'
                        : task.status === 'in_progress'
                        ? 'bg-amber-500'
                        : task.status === 'review'
                        ? 'bg-blue-500'
                        : 'bg-slate-300'
                    }`}
                  />
                  <div>
                    <h3 className="font-semibold text-slate-900">{task.title}</h3>
                    <p className="mt-1 text-sm text-slate-500">{task.description}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                      <span className="flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5" />
                        Assigned to <strong className="text-slate-700">{task.assigned_employee?.username}</strong>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        Due {formatDate(task.deadline)}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Shield className="h-3.5 w-3.5" />
                        Created by {task.creator_manager?.username}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`badge ${getStatusColor(task.status)}`}>
                    {task.status?.replace('_', ' ')}
                  </span>
                  {(canManage || task.assign_to === user?.id) && (
                    <>
                      <button
                        onClick={() => openEdit(task)}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-primary-50 hover:text-primary-600 transition-colors"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      {canManage && (
                        <button
                          onClick={() => setDeleteTarget(task)}
                          className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create New Task">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Title</label>
            <input
              type="text" required
              value={createForm.title}
              onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
              className="input-field mt-1.5"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Description</label>
            <textarea
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              className="input-field mt-1.5 h-20 resize-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">Team</label>
              <select
                required
                value={createForm.team_id}
                onChange={(e) => setCreateForm({ ...createForm, team_id: e.target.value })}
                className="input-field mt-1.5 bg-white"
              >
                <option value="">Select...</option>
                {teams?.map((t) => (
                  <option key={t.id} value={t.id}>{t.team_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Assign To (User ID)</label>
              <input
                type="number" required
                value={createForm.assign_to}
                onChange={(e) => setCreateForm({ ...createForm, assign_to: e.target.value })}
                className="input-field mt-1.5"
                placeholder="User ID"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">Deadline</label>
              <input
                type="date"
                value={createForm.dead_line}
                onChange={(e) => setCreateForm({ ...createForm, dead_line: e.target.value })}
                className="input-field mt-1.5"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Status</label>
              <select
                value={createForm.status}
                onChange={(e) => setCreateForm({ ...createForm, status: e.target.value })}
                className="input-field mt-1.5 bg-white"
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="review">Review</option>
                <option value="completed">Completed</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Update Task">
        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Status</label>
            <select
              value={editForm.status || ''}
              onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
              className="input-field mt-1.5 bg-white"
            >
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="review">Review</option>
              <option value="completed">Completed</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Status Comment</label>
            <textarea
              value={editForm.status_comment || ''}
              onChange={(e) => setEditForm({ ...editForm, status_comment: e.target.value })}
              className="input-field mt-1.5 h-20 resize-none"
              placeholder="Why is the status changing?"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowEdit(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Saving...' : 'Update Task'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Task"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        isLoading={submitting}
      />

      <Toast toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
