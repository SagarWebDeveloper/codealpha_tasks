import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { projectApi } from '../api';
import { getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import ProjectFormModal from '../components/ProjectFormModal';
import EmptyState from '../components/EmptyState';
import { RoleBadge } from '../components/Badges';
import { Skeleton } from '../components/Loader';
import Avatar from '../components/Avatar';
import { ArrowRight, Folder, Pencil, Plus, Trash, Users } from '../components/Icons';

export default function Projects() {
  const toast = useToast();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = async () => {
    try {
      const { data } = await projectApi.list();
      setProjects(data.data.projects);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not load projects'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (project) => {
    setEditing(project);
    setFormOpen(true);
  };

  const handleSubmit = async (values) => {
    if (editing) {
      const { data } = await projectApi.update(editing._id, values);
      setProjects((current) =>
        current.map((project) =>
          project._id === editing._id
            ? {
                ...project,
                ...data.data.project,
                ownerId: data.data.project.ownerId?.name ? data.data.project.ownerId : project.ownerId,
              }
            : project
        )
      );
      toast.success('Project updated');
    } else {
      const { data } = await projectApi.create(values);
      setProjects((current) => [{ ...data.data.project, ownerId: user }, ...current]);
      toast.success('Project created');
    }
    window.dispatchEvent(new Event('projects:changed'));
  };

  const handleDelete = async (project) => {
    if (!window.confirm(`Delete “${project.name}”? All tasks and comments will be removed.`)) {
      return;
    }
    try {
      await projectApi.remove(project._id);
      setProjects((current) => current.filter((item) => item._id !== project._id));
      toast.success('Project deleted');
      window.dispatchEvent(new Event('projects:changed'));
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not delete project'));
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Projects</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {loading ? 'Loading your projects…' : `${projects.length} project${projects.length === 1 ? '' : 's'} you're part of`}
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary self-start sm:self-auto">
          <Plus className="h-4 w-4" /> New project
        </button>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="card p-5">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="mt-3 h-4 w-full" />
              <Skeleton className="mt-2 h-4 w-2/3" />
              <Skeleton className="mt-5 h-8 w-full" />
            </div>
          ))}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          icon={Folder}
          title="No projects yet"
          description="Create your first project to start organising tasks on a Kanban board."
          action={
            <button type="button" onClick={openCreate} className="btn-primary">
              <Plus className="h-4 w-4" /> Create project
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => {
            const canManage = ['owner', 'admin'].includes(project.role);
            return (
              <div
                key={project._id}
                className="card group flex flex-col overflow-hidden p-0 transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="h-1.5 w-full" style={{ backgroundColor: project.color || '#6366f1' }} />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/projects/${project._id}`}
                      className="flex items-center gap-2.5"
                    >
                      <span
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold text-white"
                        style={{ backgroundColor: project.color || '#6366f1' }}
                      >
                        {project.name?.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="text-base font-semibold text-slate-900 transition group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                        {project.name}
                      </span>
                    </Link>
                    {canManage && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(project)}
                          className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                          aria-label="Edit project"
                          title="Edit project"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(project)}
                          className="rounded-md p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                          aria-label="Delete project"
                          title="Delete project"
                        >
                          <Trash className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <p className="mt-3 line-clamp-2 min-h-[2.5rem] text-sm text-slate-500 dark:text-slate-400">
                    {project.description || 'No description provided.'}
                  </p>

                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" /> {project.memberCount}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Folder className="h-3.5 w-3.5" /> {project.taskCount} tasks
                      </span>
                    </div>
                    <RoleBadge role={project.role} />
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <Avatar user={project.ownerId} size="xs" />
                      <span className="text-xs text-slate-400">
                        {project.ownerId?.name ? `Owned by ${project.ownerId.name}` : ''}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(`/projects/${project._id}`)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      Open board <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ProjectFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        project={editing}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
