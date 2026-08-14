import { useState } from 'react'
import { Plus, User, Users, Trash2, Edit3, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks/useFetch'
import { teamApi } from '../lib/api'
import PageHeader from '../components/PageHeader'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'
import { useToast } from '../hooks/useToast'
import Toast from '../components/Toast'

export default function Teams() {
  const { canManage } = useAuth()
  const { toasts, addToast, removeToast } = useToast()
  const [showCreate, setShowCreate] = useState(false)
  const [showAssign, setShowAssign] = useState(false)
  const [selectedTeam, setSelectedTeam] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [createForm, setCreateForm] = useState({ team_name: '', description: '' })
  const [assignForm, setAssignForm] = useState({ user_id: '' })
  const [submitting, setSubmitting] = useState(false)

  const {
    data: teams,
    loading,
    error: teamsError,
    execute: fetchTeams,
    setData: setTeams,
  } = useFetch(teamApi.list, [], true)

  // Handle API errors gracefully - show error UI instead of blank screen
  if (teamsError && !loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <PageHeader title="Teams" description="Manage your teams" />
        <EmptyState 
          title="Unable to load teams" 
          description={teamsError || "An error occurred"}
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

  const handleCreate = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = await teamApi.create(createForm)
      setTeams((prev) => [...(prev || []), res.data])
      addToast('Team created successfully', 'success')
      setShowCreate(false)
      setCreateForm({ team_name: '', description: '' })
    } catch (err) {
      addToast(getApiErrorMessage(err, 'Failed to create team'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setSubmitting(true)
    try {
      await teamApi.delete(deleteTarget.id)
      setTeams((prev) => prev.filter((t) => t.id !== deleteTarget.id))
      addToast('Team deleted successfully', 'success')
      setDeleteTarget(null)
    } catch (err) {
      addToast(getApiErrorMessage(err, 'Failed to delete team'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleAssign = async (e) => {
    e.preventDefault()
    if (!selectedTeam || !assignForm.user_id) return
    setSubmitting(true)
    try {
      await teamApi.assignUser(assignForm.user_id, selectedTeam.id)
      addToast('User assigned to team', 'success')
      setShowAssign(false)
      setAssignForm({ user_id: '' })
      fetchTeams()
    } catch (err) {
      addToast(getApiErrorMessage(err, 'Failed to assign user'), 'error')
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

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Teams"
        description="Organize your workforce into teams"
        action={
          canManage && (
            <button onClick={() => setShowCreate(true)} className="btn-primary">
              <Plus className="h-4 w-4" />
              New Team
            </button>
          )
        }
      />

      {teams?.length === 0 ? (
        <EmptyState
          title="No teams yet"
          description="Create your first team to start organizing members."
          action={
            canManage && (
              <button onClick={() => setShowCreate(true)} className="btn-primary">
                <Plus className="h-4 w-4" />
                Create Team
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {teams?.map((team) => (
            <div key={team.id} className="card p-5 transition-all hover:shadow-md">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-slate-900">{team.team_name}</h3>
                  <p className="mt-0.5 text-sm text-slate-500">{team.description || 'No description'}</p>
                </div>
                {canManage && (
                  <div className="flex gap-1">
                    <button
                      onClick={() => { setSelectedTeam(team); setShowAssign(true) }}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-primary-50 hover:text-primary-600 transition-colors"
                      title="Assign member"
                    >
                      <Users className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(team)}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                      title="Delete team"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                <User className="h-3.5 w-3.5" />
                Led by <span className="font-medium text-slate-700">{team.leader?.username}</span>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <div className="flex -space-x-2">
                  {team.members?.slice(0, 4).map((m) => (
                    <div
                      key={m.id}
                      className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-slate-200 text-xs font-medium text-slate-600"
                      title={m.username}
                    >
                      {m.username?.[0]?.toUpperCase()}
                    </div>
                  ))}
                  {team.members?.length > 4 && (
                    <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-slate-100 text-xs text-slate-500">
                      +{team.members.length - 4}
                    </div>
                  )}
                </div>
                <span className="text-xs text-slate-400">
                  {(team.members?.length || 0) + 1} members
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create New Team">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Team Name</label>
            <input
              type="text"
              required
              value={createForm.team_name}
              onChange={(e) => setCreateForm({ ...createForm, team_name: e.target.value })}
              className="input-field mt-1.5"
              placeholder="e.g. Backend Team"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Description</label>
            <textarea
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              className="input-field mt-1.5 h-20 resize-none"
              placeholder="What does this team do?"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Creating...' : 'Create Team'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Assign Modal */}
      <Modal isOpen={showAssign} onClose={() => setShowAssign(false)} title={`Assign to ${selectedTeam?.team_name}`}>
        <form onSubmit={handleAssign} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">User ID</label>
            <input
              type="number"
              required
              value={assignForm.user_id}
              onChange={(e) => setAssignForm({ ...assignForm, user_id: e.target.value })}
              className="input-field mt-1.5"
              placeholder="Enter user ID"
            />
            <p className="mt-1 text-xs text-slate-500">Enter the ID of the user you want to assign to this team.</p>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowAssign(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Assigning...' : 'Assign User'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Team"
        message={`Are you sure you want to delete "${deleteTarget?.team_name}"? This action cannot be undone.`}
        isLoading={submitting}
      />

      <Toast toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
