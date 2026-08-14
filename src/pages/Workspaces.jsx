import { useState } from 'react'
import { Mail, Shield, User, Plus, AlertCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks/useFetch'
import { workspaceApi } from '../lib/api'
import { getRoleColor, getApiErrorMessage } from '../lib/utils'
import PageHeader from '../components/PageHeader'
import Modal from '../components/Modal'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'
import { useToast } from '../hooks/useToast'
import Toast from '../components/Toast'

export default function Workspaces() {
  const { user, isAdmin, fetchUser } = useAuth()
  const { toasts, addToast, removeToast } = useToast()
  const [showInvite, setShowInvite] = useState(false)
  const [showCreate, setShowCreate] = useState(false)
  const [inviteForm, setInviteForm] = useState({ email: '', role: 'user' })
  const [createForm, setCreateForm] = useState({ name: '', email: '' })
  const [submitting, setSubmitting] = useState(false)

  const {
    data: workspace,
    loading,
    error: workspaceError,
    execute: fetchWorkspace,
  } = useFetch(workspaceApi.current, [], true)

  // Handle API errors gracefully - show error UI instead of blank screen
  if (workspaceError && !loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <PageHeader title="Workspace" description="Manage your workspace" />
        <EmptyState 
          title="Unable to load workspace" 
          description={workspaceError || "An error occurred"}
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

  const hasWorkspace = !!workspace?.id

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
      const res = await workspaceApi.create(createForm)
      addToast('Workspace created successfully', 'success')
      setShowCreate(false)
      setCreateForm({ name: '', email: '' })
      // Refresh workspace AND user (role changes to admin, workspace_id set)
      await fetchWorkspace()
      await fetchUser()
    } catch (err) {
      addToast(getApiErrorMessage(err, 'Failed to create workspace'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <LoadingSpinner size="xl" />
      </div>
    )
  }

  // New user without workspace — show creation prompt
  if (!hasWorkspace) {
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
              <button
                onClick={() => setShowCreate(true)}
                className="btn-primary mt-6 w-full"
              >
                <Plus className="h-4 w-4" />
                Create Workspace
              </button>
            </div>
          </div>
        </div>

        {/* Create Workspace Modal */}
        <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create Workspace">
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700">Workspace Name</label>
              <input
                type="text"
                required
                value={createForm.name}
                onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
                className="input-field mt-1.5"
                placeholder="Acme Corp"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">Workspace Email</label>
              <input
                type="email"
                required
                value={createForm.email}
                onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                className="input-field mt-1.5"
                placeholder="admin@acme.com"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">
                Cancel
              </button>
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
      <PageHeader
        title="Workspace"
        description="Manage your workspace and members"
        action={
          isAdmin && (
            <div className="flex gap-3">
              <button onClick={() => setShowInvite(true)} className="btn-primary">
                <Mail className="h-4 w-4" />
                Invite Member
              </button>
            </div>
          )
        }
      />

      {/* Workspace Card */}
      <div className="card overflow-hidden">
        <div className="bg-gradient-to-r from-primary-50 to-white px-6 py-6 border-b border-slate-100">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{workspace?.name}</h2>
              <p className="mt-1 text-sm text-slate-500 flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" />
                {workspace?.email}
              </p>
            </div>
            <span className="badge bg-emerald-50 text-emerald-700 ring-emerald-600/20">Active</span>
          </div>
          <div className="mt-4 flex gap-6 text-sm">
            <div>
              <span className="font-semibold text-slate-900">{members.length}</span>{' '}
              <span className="text-slate-500">members</span>
            </div>
            <div>
              <span className="font-semibold text-slate-900">{workspace?.teams?.length || 0}</span>{' '}
              <span className="text-slate-500">teams</span>
            </div>
            <div>
              <span className="font-semibold text-slate-900">{workspace?.projects?.length || 0}</span>{' '}
              <span className="text-slate-500">projects</span>
            </div>
          </div>
        </div>

        {/* Members List */}
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Members</h3>
        </div>
        {members.length === 0 ? (
          <div className="p-6">
            <EmptyState title="No members" description="Invite team members to your workspace." />
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {members.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between px-6 py-4 transition-colors hover:bg-slate-50/50"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-100 text-sm font-bold text-primary-700">
                    {member.username?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">{member.username}</p>
                    <p className="text-xs text-slate-500">{member.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`badge ${getRoleColor(member.role)}`}>
                    {member.role === 'admin' && <Shield className="mr-1 h-3 w-3" />}
                    {member.role === 'user' && <User className="mr-1 h-3 w-3" />}
                    {member.role}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Invite Modal */}
      <Modal isOpen={showInvite} onClose={() => setShowInvite(false)} title="Invite Team Member">
        <form onSubmit={handleInvite} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Email Address</label>
            <input
              type="email"
              required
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
            <button type="button" onClick={() => setShowInvite(false)} className="btn-secondary">
              Cancel
            </button>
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
