import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { columnApi, projectApi, taskApi } from '../api';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import BoardColumn from '../components/BoardColumn';
import TaskModal from '../components/TaskModal';
import MembersModal from '../components/MembersModal';
import ProjectFormModal from '../components/ProjectFormModal';
import Avatar from '../components/Avatar';
import EmptyState from '../components/EmptyState';
import { PriorityBadge } from '../components/Badges';
import { PageLoader } from '../components/Loader';
import {
  ArrowLeft,
  Folder,
  Plus,
  Settings,
  Trash,
  Users,
  X,
} from '../components/Icons';

const sortedByOrder = (list) =>
  [...list].sort(
    (a, b) =>
      (a.order ?? 0) - (b.order ?? 0) ||
      new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

export default function ProjectBoard() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { socket, joinProject, leaveProject } = useSocket();
  const toast = useToast();

  const [project, setProject] = useState(null);
  const [columns, setColumns] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeTask, setActiveTask] = useState(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [createColumnId, setCreateColumnId] = useState(null);

  const [membersOpen, setMembersOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  const [addColumnOpen, setAddColumnOpen] = useState(false);
  const [newColumnTitle, setNewColumnTitle] = useState('');
  const [addingColumn, setAddingColumn] = useState(false);
  const openedFromQuery = useRef(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const canManage = ['owner', 'admin'].includes(project?.role);

  const loadAll = useCallback(async () => {
    try {
      const [projectRes, columnsRes, tasksRes, membersRes] = await Promise.all([
        projectApi.get(id),
        projectApi.columns(id),
        projectApi.tasks(id, { limit: 1000 }),
        projectApi.members(id),
      ]);
      setProject(projectRes.data.data.project);
      setColumns(columnsRes.data.data.columns);
      setTasks(tasksRes.data.data.tasks);
      setMembers(membersRes.data.data.members);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load this project'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  const refetchMembers = useCallback(async () => {
    try {
      const { data } = await projectApi.members(id);
      setMembers(data.data.members);
    } catch (err) {
      // ignore
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!id) return undefined;
    joinProject(id);

    const belongs = (task) => String(task.projectId) === String(id);

    const onTaskCreated = (task) => {
      if (!belongs(task)) return;
      setTasks((current) =>
        current.some((item) => item._id === task._id) ? current : [...current, task]
      );
    };
    const onTaskChanged = (task) => {
      if (!belongs(task)) return;
      setTasks((current) => current.map((item) => (item._id === task._id ? task : item)));
    };
    const onTaskDeleted = (payload) => {
      setTasks((current) => current.filter((item) => item._id !== payload._id));
    };
    const onColumnCreated = (column) => {
      setColumns((current) =>
        current.some((item) => item._id === column._id) ? current : [...current, column]
      );
    };
    const onColumnUpdated = (column) => {
      setColumns((current) =>
        current.map((item) => (item._id === column._id ? column : item))
      );
    };
    const onColumnDeleted = (payload) => {
      setColumns((current) => current.filter((item) => item._id !== payload._id));
      if (Array.isArray(payload.taskIds)) {
        setTasks((current) => current.filter((item) => !payload.taskIds.includes(item._id)));
      }
    };
    const onMemberAdded = () => refetchMembers();
    const onMemberRemoved = (payload) => {
      if (String(payload.userId) === String(user?._id)) {
        navigate('/projects');
        return;
      }
      setMembers((current) =>
        current.filter((member) => String(member.user?._id) !== String(payload.userId))
      );
    };
    const onProjectUpdated = (updated) => {
      setProject((current) => (current ? { ...current, ...updated } : current));
    };
    const onProjectDeleted = () => navigate('/projects');

    socket.on('task:created', onTaskCreated);
    socket.on('task:updated', onTaskChanged);
    socket.on('task:moved', onTaskChanged);
    socket.on('task:deleted', onTaskDeleted);
    socket.on('column:created', onColumnCreated);
    socket.on('column:updated', onColumnUpdated);
    socket.on('column:deleted', onColumnDeleted);
    socket.on('member:added', onMemberAdded);
    socket.on('member:removed', onMemberRemoved);
    socket.on('project:updated', onProjectUpdated);
    socket.on('project:deleted', onProjectDeleted);

    return () => {
      socket.off('task:created', onTaskCreated);
      socket.off('task:updated', onTaskChanged);
      socket.off('task:moved', onTaskChanged);
      socket.off('task:deleted', onTaskDeleted);
      socket.off('column:created', onColumnCreated);
      socket.off('column:updated', onColumnUpdated);
      socket.off('column:deleted', onColumnDeleted);
      socket.off('member:added', onMemberAdded);
      socket.off('member:removed', onMemberRemoved);
      socket.off('project:updated', onProjectUpdated);
      socket.off('project:deleted', onProjectDeleted);
      leaveProject(id);
    };
  }, [id, socket, joinProject, leaveProject, refetchMembers, navigate, user?._id]);

  useEffect(() => {
    const taskId = searchParams.get('task');
    if (!taskId) {
      openedFromQuery.current = false;
      return;
    }
    if (loading || openedFromQuery.current) return;
    openedFromQuery.current = true;
    const existing = tasks.find((task) => task._id === taskId);
    if (existing) {
      setSelectedTask(existing);
      setTaskModalOpen(true);
    } else {
      taskApi
        .get(taskId)
        .then(({ data }) => {
          setTasks((current) =>
            current.some((task) => task._id === taskId) ? current : [...current, data.data.task]
          );
          setSelectedTask(data.data.task);
          setTaskModalOpen(true);
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, loading]);

  const tasksByColumn = useMemo(() => {
    const map = {};
    columns.forEach((column) => {
      map[column._id] = [];
    });
    tasks.forEach((task) => {
      const key = String(task.columnId);
      if (!map[key]) map[key] = [];
      map[key].push(task);
    });
    Object.keys(map).forEach((key) => {
      map[key] = sortedByOrder(map[key]);
    });
    return map;
  }, [columns, tasks]);

  const orderedColumns = useMemo(
    () => [...columns].sort((a, b) => a.order - b.order),
    [columns]
  );

  const openTask = (task) => {
    setSelectedTask(task);
    setCreateColumnId(null);
    setTaskModalOpen(true);
  };

  const openCreateTask = (column) => {
    setSelectedTask(null);
    setCreateColumnId(column._id);
    setTaskModalOpen(true);
  };

  const closeTaskModal = () => {
    setTaskModalOpen(false);
    setSelectedTask(null);
    if (searchParams.get('task')) {
      const next = new URLSearchParams(searchParams);
      next.delete('task');
      setSearchParams(next, { replace: true });
    }
  };

  const handleTaskCreated = (task) => {
    setTasks((current) =>
      current.some((item) => item._id === task._id) ? current : [...current, task]
    );
  };
  const handleTaskUpdated = (task) => {
    setTasks((current) => current.map((item) => (item._id === task._id ? task : item)));
  };
  const handleTaskDeleted = (taskId) => {
    setTasks((current) => current.filter((item) => item._id !== taskId));
  };

  const handleDragStart = (event) => {
    const task = tasks.find((item) => item._id === event.active.id);
    setActiveTask(task || null);
  };

  const handleDragEnd = async ({ active, over }) => {
    const dragged = activeTask;
    setActiveTask(null);
    if (!over || !dragged) return;

    const activeId = active.id;
    const overId = over.id;
    if (String(activeId) === String(overId)) return;

    let targetColumnId;
    let overTaskId = null;

    if (String(overId).startsWith('column:')) {
      targetColumnId = String(overId).slice('column:'.length);
    } else {
      const overTask = tasks.find((task) => task._id === overId);
      if (!overTask) return;
      targetColumnId = String(overTask.columnId);
      overTaskId = overTask._id;
    }

    const columnTasks = sortedByOrder(
      tasks.filter(
        (task) => String(task.columnId) === String(targetColumnId) && task._id !== activeId
      )
    );

    let insertIndex = columnTasks.length;
    if (overTaskId) {
      const overIndex = columnTasks.findIndex((task) => task._id === overTaskId);
      if (overIndex === -1) {
        insertIndex = columnTasks.length;
      } else {
        const translated = active.rect.current.translated;
        const isBelow =
          translated && translated.top > over.rect.top + over.rect.height / 2;
        insertIndex = isBelow ? overIndex + 1 : overIndex;
      }
    }

    const prev = columnTasks[insertIndex - 1];
    const next = columnTasks[insertIndex];
    let newOrder;
    if (prev && next) newOrder = (prev.order + next.order) / 2;
    else if (prev) newOrder = prev.order + 1;
    else if (next) newOrder = next.order - 1;
    else newOrder = 0;

    const sameColumn = String(dragged.columnId) === String(targetColumnId);
    if (sameColumn && dragged.order === newOrder) return;

    setTasks((current) =>
      current.map((task) =>
        task._id === activeId ? { ...task, columnId: targetColumnId, order: newOrder } : task
      )
    );

    try {
      const { data } = await taskApi.update(activeId, { columnId: targetColumnId, order: newOrder });
      setTasks((current) =>
        current.map((task) => (task._id === activeId ? data.data.task : task))
      );
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not move task'));
      loadAll();
    }
  };

  const handleAddColumn = async (event) => {
    event.preventDefault();
    const title = newColumnTitle.trim();
    if (!title) return;
    setAddingColumn(true);
    try {
      const { data } = await projectApi.createColumn(id, { title });
      setColumns((current) =>
        current.some((column) => column._id === data.data.column._id)
          ? current
          : [...current, data.data.column]
      );
      setNewColumnTitle('');
      setAddColumnOpen(false);
      toast.success('Column added');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not add column'));
    } finally {
      setAddingColumn(false);
    }
  };

  const handleRenameColumn = async (column, title) => {
    setColumns((current) =>
      current.map((item) => (item._id === column._id ? { ...item, title } : item))
    );
    try {
      await columnApi.update(column._id, { title });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not rename column'));
      loadAll();
    }
  };

  const handleDeleteColumn = async (column) => {
    if (!window.confirm(`Delete “${column.title}” and all of its tasks?`)) return;
    try {
      await columnApi.remove(column._id);
      setColumns((current) => current.filter((item) => item._id !== column._id));
      setTasks((current) =>
        current.filter((task) => String(task.columnId) !== String(column._id))
      );
      toast.success('Column deleted');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete column'));
    }
  };

  const handleMoveColumn = async (column, direction) => {
    const index = orderedColumns.findIndex((item) => item._id === column._id);
    const swapIndex = index + direction;
    if (swapIndex < 0 || swapIndex >= orderedColumns.length) return;
    const other = orderedColumns[swapIndex];

    setColumns((current) =>
      current.map((item) => {
        if (item._id === column._id) return { ...item, order: other.order };
        if (item._id === other._id) return { ...item, order: column.order };
        return item;
      })
    );

    try {
      await Promise.all([
        columnApi.update(column._id, { order: other.order }),
        columnApi.update(other._id, { order: column.order }),
      ]);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not reorder columns'));
      loadAll();
    }
  };

  const handleProjectSave = async (values) => {
    const { data } = await projectApi.update(id, values);
    setProject((current) => ({ ...current, ...data.data.project }));
    toast.success('Project updated');
  };

  const handleDeleteProject = async () => {
    if (!window.confirm(`Delete “${project?.name}”? This removes all tasks and data.`)) return;
    try {
      await projectApi.remove(id);
      toast.success('Project deleted');
      navigate('/projects');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete project'));
    }
  };

  if (loading) return <PageLoader label="Loading board" />;

  if (error || !project) {
    return (
      <div className="mx-auto max-w-lg py-16">
        <EmptyState
          icon={Folder}
          title="Project unavailable"
          description={error || 'This project does not exist or you no longer have access.'}
          action={
            <Link to="/projects" className="btn-primary">
              <ArrowLeft className="h-4 w-4" /> Back to projects
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="h-4 w-4" /> All projects
        </Link>

        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div className="flex items-start gap-3">
            <span
              className="mt-1 h-10 w-10 shrink-0 rounded-xl"
              style={{ backgroundColor: project.color || '#6366f1' }}
            />
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{project.name}</h1>
              <p className="mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
                {project.description || 'No description provided.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMembersOpen(true)}
              className="btn-secondary"
            >
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">Members</span>
              <span className="rounded-full bg-slate-200 px-1.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-200">
                {members.length}
              </span>
            </button>
            {canManage && (
              <button type="button" onClick={() => setFormOpen(true)} className="btn-secondary">
                <Settings className="h-4 w-4" />
                <span className="hidden sm:inline">Settings</span>
              </button>
            )}
            {canManage && (
              <button
                type="button"
                onClick={handleDeleteProject}
                className="btn-ghost text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                aria-label="Delete project"
                title="Delete project"
              >
                <Trash className="h-4 w-4" />
              </button>
            )}
            <div className="flex -space-x-2 pl-1">
              {members.slice(0, 5).map((member) => (
                <Avatar key={member._id || member.user?._id} user={member.user} size="sm" ring />
              ))}
            </div>
          </div>
        </div>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragCancel={() => setActiveTask(null)}
        onDragEnd={handleDragEnd}
      >
        <div className="flex items-start gap-3 overflow-x-auto pb-4">
          {orderedColumns.map((column, index) => (
            <BoardColumn
              key={column._id}
              column={column}
              tasks={tasksByColumn[column._id] || []}
              onOpenTask={openTask}
              onAddTask={openCreateTask}
              onRenameColumn={handleRenameColumn}
              onDeleteColumn={handleDeleteColumn}
              onMoveColumn={handleMoveColumn}
              canMoveLeft={index > 0}
              canMoveRight={index < orderedColumns.length - 1}
            />
          ))}

          <div className="w-72 shrink-0">
            {addColumnOpen ? (
              <form
                onSubmit={handleAddColumn}
                className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
              >
                <input
                  autoFocus
                  className="input"
                  placeholder="Column title"
                  value={newColumnTitle}
                  onChange={(event) => setNewColumnTitle(event.target.value)}
                  maxLength={60}
                />
                <div className="mt-2 flex items-center gap-2">
                  <button type="submit" className="btn-primary btn-sm" disabled={addingColumn}>
                    {addingColumn ? 'Adding…' : 'Add column'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddColumnOpen(false);
                      setNewColumnTitle('');
                    }}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    aria-label="Cancel"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setAddColumnOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white/60 px-3 py-3 text-sm font-medium text-slate-500 transition hover:border-indigo-400 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400"
              >
                <Plus className="h-4 w-4" /> Add another column
              </button>
            )}
          </div>
        </div>

        <DragOverlay dropAnimation={null}>
          {activeTask ? (
            <div className="w-72 rotate-2 rounded-lg border border-indigo-300 bg-white p-3 shadow-2xl dark:border-indigo-500/50 dark:bg-slate-800">
              <div className="mb-1.5">
                <PriorityBadge priority={activeTask.priority} />
              </div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                {activeTask.title}
              </p>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      <TaskModal
        open={taskModalOpen}
        onClose={closeTaskModal}
        task={selectedTask}
        project={project}
        columns={orderedColumns}
        members={members}
        initialColumnId={createColumnId}
        currentUser={user}
        onCreated={handleTaskCreated}
        onUpdated={handleTaskUpdated}
        onDeleted={handleTaskDeleted}
      />

      <MembersModal
        open={membersOpen}
        onClose={() => setMembersOpen(false)}
        project={project}
        members={members}
        currentRole={project.role}
        currentUser={user}
        onRefresh={refetchMembers}
      />

      <ProjectFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        project={project}
        onSubmit={handleProjectSave}
      />
    </div>
  );
}
