import { useState, useEffect } from 'react'
import {
  CheckSquare,
  Clock,
  CheckCircle2,
  Users,
  FolderKanban,
  Mail,
  Plus,
  AlertCircle,
  Shield,
  User,
  TrendingUp,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks/useFetch'
import { workspaceApi, taskApi, projectApi, teamApi } from '../lib/api'
import { formatDate, getStatusColor, getRoleColor } from '../lib/utils'
import Modal from '../components/Modal'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'
import { useToast } from '../hooks/useToast'
import Toast from '../components/Toast'

function StatCard({ title, value, icon: Icon, color, subtitle }) {
  const colors = {
    primary: 'bg-primary-50 text-primary-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    purple: 'bg-purple-50 text-purple-600',
    rose: 'bg-rose-50 text-rose-600',
    blue: 'bg-blue-50 text-blue-600',
  }

  return (
    <div className="card p-5 transition-all hover:shadow-md">
      <div className="flex items-center justify-between">
        <div className={`rounded-lg p-2.5 ${colors[color]}`}>
          <Icon className="h-5 w-5" />
        </div>
        <span className="text-2xl font-bold text-slate-900">{value}</span>
      </div>
      <p className="mt-3 text-sm font-medium text-slate-900">{title}</p>
      {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
    </div>
  )
}

export default function Dashboard() {
  const { user, isAdmin, fetchUser } = useAuth()
  const { toasts, addToast, removeToast } = useToast()
  const [showInvite, setShowInvite] = useState(false)
  const [showCreate, setShowCreate] = useState(false)
  const [inviteForm, setInviteForm] = useState({ email: '', role: 'user' })
  const [createForm, setCreateForm] = useState({ name: '', email: '' })
  const [submitting, setSubmitting] = useState(false)

  const {
    data: workspace,
    loading: wsLoading,
    error: wsError,
    execute: fetchWorkspace,
  } = useFetch(workspaceApi.current, [], true)

  const {
    data: tasks,
    loading: tasksLoading,
    error: tasksError,
    execute: fetchTasks,
  } = useFetch(taskApi.list, [], true)

  const {
    data: projects,
    loading: projectsLoading,
    error: projectsError,
    execute: fetchProjects,
  } = useFetch(projectApi.list, [], true)

  const {
    data: teams,
    loading: teamsLoading,
    error: teamsError,
    execute: fetchTeams,
  } = useFetch(teamApi.list, [], true)

  useEffect(() => {
    fetchTasks()
    fetchProjects()
    fetchTeams()
  }, [])

  // Handle API errors gracefully - show error UI instead of blank screen
  const hasError = wsError || tasksError || projectsError || teamsError
  
  if (hasError && !wsLoading && !tasksLoading && !projectsLoading && !teamsLoading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <EmptyState 
          title="Unable to load dashboard" 
          description={wsError || tasksError || projectsError || teamsError || "An error occurred"}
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

  const taskList = tasks || []
  const inProgress = taskList.filter((t) => t.status === 'in_progress').length
  const completed = taskList.filter((t) => t.status === 'completed' || t.status === 'done').length
  const pending = taskList.filter((t) => t.status === 'pending').length

  const handleInvite = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await workspaceApi.invite(inviteForm)
      addToast(`Invitation sent to ${inviteForm.email}`, 'success')
      setShowInvite(false)
      setInviteForm({ email: '', role: 'user' })
    } catch (err) {
      addToast(getApiErrorMessage(err, 'Failed to send invitation'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      await workspaceApi.create(createForm)
      addToast('Workspace created successfully', 'success')
      setShowCreate(false)
      setCreateForm({ name: '', email: '' })
      await fetchWorkspace()
      await fetchUser()
    } catch (err) {
      addToast(getApiErrorMessage(err, 'Failed to create workspace'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const isLoading = wsLoading || tasksLoading || projectsLoading || teamsLoading

  // Show loading state explicitly - prevents blank white screen
  if (isLoading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <LoadingSpinner size="xl" />
      </div>
    )
  }

  // New user without workspace
  if (!workspace?.id) {
    return (
      <div className="space-y-6 animate-fade-in">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-900">Welcome to Taskio</h1>
          <p className="mt-2 text-slate-500">Create a workspace to start managing your team.</p>
        </div>

        <div className="mx-auto max-w-lg">
          <div className="card p-8">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-100 text-primary-600">
                <Plus className="h-8 w-8" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-slate-900">Create Your Workspace</h2>
              <p className="mt-2 text-sm text-slate-500">
                A workspace is where your teams, projects, and tasks live. You will be the admin.
              </p>
              <button onClick={() => setShowCreate(true)} className="btn-primary mt-6 w-full">
                <Plus className="h-4 w-4" />
                Create Workspace
              </button>
            </div>
          </div>
        </div>

        <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create Workspace">
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">Workspace Name</label>
              <input
                type="text" required
                value={createForm.name}
                onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                className="input-field mt-1.5"
                placeholder="Acme Corp"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Workspace Email</label>
              <input
                type="email" required
                value={createForm.email}
                onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                className="input-field mt-1.5"
                placeholder="admin@acme.com"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? 'Creating...' : 'Create Workspace'}
              </button>
            </div>
          </form>
        </Modal>

        <Toast toasts={toasts} onRemove={removeToast} />
      </div>
    )
  }

  const members = workspace?.users || []

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Workspace Header Card */}
      <div className="card overflow-hidden">
        <div className="bg-gradient-to-r from-primary-50 to-white px-6 py-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-slate-900">{workspace?.name}</h1>
                <span className="badge bg-emerald-50 text-emerald-700 ring-emerald-600/20">Active</span>
              </div>
              <p className="mt-1 text-sm text-slate-500 flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" />
                {workspace?.email}
              </p>
            </div>
            {isAdmin && (
              <div className="flex gap-3">
                <button onClick={() => setShowInvite(true)} className="btn-primary">
                  <Mail className="h-4 w-4" />
                  Invite Member
                </button>
              </div>
            )}
          </div>

          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-lg bg-white/60 px-4 py-3">
              <p className="text-2xl font-bold text-slate-900">{members.length}</p>
              <p className="text-xs text-slate-500">Members</p>
            </div>
            <div className="rounded-lg bg-white/60 px-4 py-3">
              <p className="text-2xl font-bold text-slate-900">{teams?.length || 0}</p>
              <p className="text-xs text-slate-500">Teams</p>
            </div>
            <div className="rounded-lg bg-white/60 px-4 py-3">
              <p className="text-2xl font-bold text-slate-900">{projects?.length || 0}</p>
              <p className="text-xs text-slate-500">Projects</p>
            </div>
            <div className="rounded-lg bg-white/60 px-4 py-3">
              <p className="text-2xl font-bold text-slate-900">{taskList.length}</p>
              <p className="text-xs text-slate-500">Tasks</p>
            </div>
          </div>
        </div>
      </div>

      {/* Analytics / Stats */}
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">Analytics</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Total Tasks" value={taskList.length} icon={CheckSquare} color="primary" subtitle="Across all teams" />
          <StatCard title="In Progress" value={inProgress} icon={Clock} color="amber" subtitle="Currently active" />
          <StatCard title="Completed" value={completed} icon={CheckCircle2} color="emerald" subtitle="This period" />
          <StatCard title="Pending" value={pending} icon={TrendingUp} color="blue" subtitle="Waiting to start" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Pending Tasks */}
        <div className="lg:col-span-2 card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h3 className="font-semibold text-slate-900">Pending Tasks</h3>
            {pending > 0 && (
              <span className="text-xs text-slate-500">{pending} waiting</span>
            )}
          </div>
          {taskList.filter((t) => t.status === 'pending').length === 0 ? (
            <div className="p-6">
              <EmptyState title="No pending tasks" description="All caught up!" />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {taskList
                .filter((t) => t.status === 'pending')
                .slice(0, 6)
                .map((task) => (
                  <div key={task.id} className="flex items-center justify-between px-6 py-4 hover:bg-slate-50/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="h-2 w-2 rounded-full bg-slate-300" />
                      <div>
                        <p className="text-sm font-medium text-slate-900">{task.title}</p>
                        <p className="text-xs text-slate-500">
                          Assigned to {task.assigned_employee?.username || 'Unassigned'} · Due {formatDate(task.deadline)}
                        </p>
                      </div>
                    </div>
                    <span className={`badge ${getStatusColor(task.status)}`}>
                      {task.status?.replace('_', ' ')}
                    </span>
                  </div>
                ))}
            </div>
          )}
        </div>

        {/* Members + Notifications */}
        <div className="space-y-6">
          {/* Members */}
          <div className="card overflow-hidden">
            <div className="border-b border-slate-100 px-6 py-4">
              <h3 className="font-semibold text-slate-900">Members</h3>
            </div>
            <div className="divide-y divide-slate-100">
              {members.slice(0, 5).map((member) => (
                <div key={member.id} className="flex items-center justify-between px-6 py-3 hover:bg-slate-50/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary-700">
                      {member.username?.[0]?.toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900">{member.username}</p>
                    </div>
                  </div>
                  <span className={`badge ${getRoleColor(member.role)}`}>
                    {member.role}
                  </span>
                </div>
              ))}
              {members.length > 5 && (
                <div className="px-6 py-3 text-center text-xs text-slate-500">
                  +{members.length - 5} more members
                </div>
              )}
            </div>
          </div>

          {/* Quick Info / Notifications */}
          <div className="card p-5">
            <h3 className="font-semibold text-slate-900 mb-3">Notifications</h3>
            {pending > 0 ? (
              <div className="flex items-start gap-3 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800 ring-1 ring-amber-500/20">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  <strong>{pending}</strong> pending task{pending !== 1 ? 's' : ''} need attention.
                </span>
              </div>
            ) : (
              <p className="text-sm text-slate-500">No new notifications.</p>
            )}
          </div>
        </div>
      </div>

      {/* Invite Modal */}
      <Modal isOpen={showInvite} onClose={() => setShowInvite(false)} title="Invite Team Member">
        <form onSubmit={handleInvite} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Email Address</label>
            <input
              type="email" required
              value={inviteForm.email}
              onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
              className="input-field mt-1.5"
              placeholder="colleague@company.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Role</label>
            <select
              value={inviteForm.role}
              onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })}
              className="input-field mt-1.5 bg-white"
            >
              <option value="user">User</option>
              <option value="manager">Manager</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowInvite(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Sending...' : 'Send Invitation'}
            </button>
          </div>
        </form>
      </Modal>

      <Toast toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
