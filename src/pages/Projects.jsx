import { useState } from 'react'
import { Plus, Trash2, Edit3, Calendar, Users } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks/useFetch'
import { projectApi, teamApi } from '../lib/api'
import { formatDate, getStatusColor, getApiErrorMessage } from '../lib/utils'
import PageHeader from '../components/PageHeader'
import Modal from '../components/Modal'
import ConfirmDialog from '../components/ConfirmDialog'
import LoadingSpinner from '../components/LoadingSpinner'
import EmptyState from '../components/EmptyState'
import { useToast } from '../hooks/useToast'
import Toast from '../components/Toast'

const STATUS_OPTIONS = [
  { value: 'planning', label: 'Planning' },
  { value: 'active', label: 'Active' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'review', label: 'Review' },
  { value: 'completed', label: 'Completed' },
  { value: 'archived', label: 'Archived' },
]

export default function Projects() {
  const { canManage } = useAuth()
  const { toasts, addToast, removeToast } = useToast()
  const [showCreate, setShowCreate] = useState(false)
  const [showAssign, setShowAssign] = useState(false)
  const [showEdit, setShowEdit] = useState(false)
  const [selectedProject, setSelectedProject] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [createForm, setCreateForm] = useState({
    title: '', description: '', deadline: '', status: 'planning',
  })
  const [editForm, setEditForm] = useState({})
  const [assignForm, setAssignForm] = useState({ team_id: '' })
  const [submitting, setSubmitting] = useState(false)

  const {
    data: projects,
    loading,
    error: projectsError,
    execute: fetchProjects,
    setData: setProjects,
  } = useFetch(projectApi.list, [], true)

  const {
    data: teams,
    error: teamsError,
    execute: fetchTeams,
  } = useFetch(teamApi.list, [], true)

  // Handle API errors gracefully - show error UI instead of blank screen
  const hasError = projectsError || teamsError
  
  if (hasError && !loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <PageHeader title="Projects" description="Track and manage your projects" />
        <EmptyState 
          title="Unable to load projects" 
          description={projectsError || teamsError || "An error occurred"}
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
      const res = await projectApi.create(createForm)
      setProjects((prev) => [...(prev || []), res.data])
      addToast('Project created successfully', 'success')
      setShowCreate(false)
      setCreateForm({ title: '', description: '', deadline: '', status: 'planning' })
    } catch (err) {
      addToast(getApiErrorMessage(err, 'Failed to create project'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    if (!selectedProject) return
    setSubmitting(true)
    try {
      const res = await projectApi.update(selectedProject.id, editForm)
      setProjects((prev) =>
        prev.map((p) => (p.id === selectedProject.id ? res.data : p))
      )
      addToast('Project updated successfully', 'success')
      setShowEdit(false)
      setSelectedProject(null)
    } catch (err) {
      addToast(getApiErrorMessage(err, 'Failed to update project'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setSubmitting(true)
    try {
      await projectApi.delete(deleteTarget.id)
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id))
      addToast('Project deleted successfully', 'success')
      setDeleteTarget(null)
    } catch (err) {
      addToast(getApiErrorMessage(err, 'Failed to delete project'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleAssign = async (e) => {
    e.preventDefault()
    if (!selectedProject || !assignForm.team_id) return
    setSubmitting(true)
    try {
      const res = await projectApi.assignTeam(selectedProject.id, assignForm.team_id)
      setProjects((prev) =>
        prev.map((p) => (p.id === selectedProject.id ? res.data : p))
      )
      addToast('Team assigned to project', 'success')
      setShowAssign(false)
      setAssignForm({ team_id: '' })
    } catch (err) {
      addToast(getApiErrorMessage(err, 'Failed to assign team'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const openEdit = (project) => {
    setSelectedProject(project)
    setEditForm({
      title: project.title,
      description: project.description || '',
      deadline: project.deadline ? project.deadline.split('T')[0] : '',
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
        title="Projects"
        description="Track and manage your projects"
        action={
          canManage && (
            <button onClick={() => setShowCreate(true)} className="btn-primary">
              <Plus className="h-4 w-4" />
              New Project
            </button>
          )
        }
      />

      {projects?.length === 0 ? (
        <EmptyState
          title="No projects yet"
          description="Create your first project to start tracking progress."
          action={
            canManage && (
              <button onClick={() => setShowCreate(true)} className="btn-primary">
                <Plus className="h-4 w-4" />
                Create Project
              </button>
            )
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="table-header">Project</th>
                  <th className="table-header">Status</th>
                  <th className="table-header">Teams</th>
                  <th className="table-header">Deadline</th>
                  <th className="table-header text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {projects?.map((project) => (
                  <tr key={project.id} className="transition-colors hover:bg-slate-50/50">
                    <td className="table-cell">
                      <div>
                        <p className="font-medium text-slate-900">{project.title}</p>
                        <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">{project.description}</p>
                      </div>
                    </td>
                    <td className="table-cell">
                      <span className={`badge ${getStatusColor(project.status)}`}>
                        {project.status?.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex flex-wrap gap-1">
                        {project.teams?.length > 0 ? (
                          project.teams.map((t) => (
                            <span
                              key={t.id}
                              className="inline-flex items-center rounded-md bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-700 ring-1 ring-inset ring-primary-600/20"
                            >
                              {t.team_name}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-slate-400">Unassigned</span>
                        )}
                      </div>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDate(project.deadline)}
                      </div>
                    </td>
                    <td className="table-cell text-right">
                      <div className="flex items-center justify-end gap-1">
                        {canManage && (
                          <>
                            <button
                              onClick={() => { setSelectedProject(project); setShowAssign(true); fetchTeams() }}
                              className="rounded-md p-1.5 text-slate-400 hover:bg-primary-50 hover:text-primary-600 transition-colors"
                              title="Assign team"
                            >
                              <Users className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => openEdit(project)}
                              className="rounded-md p-1.5 text-slate-400 hover:bg-primary-50 hover:text-primary-600 transition-colors"
                              title="Edit"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => setDeleteTarget(project)}
                              className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Modal */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create New Project">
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
              <label className="block text-sm font-medium text-slate-700">Deadline</label>
              <input
                type="date"
                value={createForm.deadline}
                onChange={(e) => setCreateForm({ ...createForm, deadline: e.target.value })}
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
                {STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Edit Project">
        <form onSubmit={handleUpdate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Title</label>
            <input
              type="text"
              value={editForm.title || ''}
              onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
              className="input-field mt-1.5"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Description</label>
            <textarea
              value={editForm.description || ''}
              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              className="input-field mt-1.5 h-20 resize-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700">Deadline</label>
            <input
              type="date"
              value={editForm.deadline || ''}
              onChange={(e) => setEditForm({ ...editForm, deadline: e.target.value })}
              className="input-field mt-1.5"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowEdit(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Assign Modal */}
      <Modal isOpen={showAssign} onClose={() => setShowAssign(false)} title={`Assign Team to ${selectedProject?.title}`}>
        <form onSubmit={handleAssign} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700">Team</label>
            <select
              required
              value={assignForm.team_id}
              onChange={(e) => setAssignForm({ ...assignForm, team_id: e.target.value })}
              className="input-field mt-1.5 bg-white"
            >
              <option value="">Select a team...</option>
              {teams?.map((t) => (
                <option key={t.id} value={t.id}>{t.team_name}</option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowAssign(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? 'Assigning...' : 'Assign Team'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Project"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        isLoading={submitting}
      />

      <Toast toasts={toasts} onRemove={removeToast} />
    </div>
  )
}
