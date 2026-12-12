import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import Avatar from './Avatar';
import CommentList from './CommentList';
import ActivityList from './ActivityList';
import { PriorityBadge } from './Badges';
import {
  Activity as ActivityIcon,
  Calendar,
  Check,
  CheckSquare,
  Flag,
  Paperclip,
  Plus,
  Trash,
  X,
} from './Icons';
import { taskApi, uploadApi } from '../api';
import { getErrorMessage } from '../api/client';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { cn, toDateInputValue } from '../utils/format';

const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

const emptyForm = (columnId) => ({
  title: '',
  description: '',
  columnId: columnId || '',
  priority: 'medium',
  dueDate: null,
  labels: [],
  assignees: [],
  checklist: [],
  attachments: [],
  completedAt: null,
});

export default function TaskModal({
  open,
  onClose,
  task,
  project,
  columns,
  members,
  initialColumnId,
  currentUser,
  onCreated,
  onUpdated,
  onDeleted,
}) {
  const toast = useToast();
  const { socket } = useSocket();
  const [form, setForm] = useState(emptyForm(initialColumnId));
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [labelInput, setLabelInput] = useState('');
  const [checklistInput, setChecklistInput] = useState('');

  const isEdit = Boolean(task);
  const columnId = task?._id;

  const initForm = (source) => {
    setForm({
      title: source.title || '',
      description: source.description || '',
      columnId: source.columnId?._id || source.columnId || initialColumnId || columns[0]?._id || '',
      priority: source.priority || 'medium',
      dueDate: source.dueDate || null,
      labels: [...(source.labels || [])],
      assignees: (source.assignees || []).map((assignee) => assignee?._id || assignee),
      checklist: (source.checklist || []).map((item) => ({ text: item.text, done: item.done })),
      attachments: (source.attachments || []).map((item) => ({ name: item.name, url: item.url })),
      completedAt: source.completedAt || null,
    });
  };

  useEffect(() => {
    if (!open) return;
    setError('');
    setLabelInput('');
    setChecklistInput('');
    if (task) {
      initForm(task);
      setActivities([]);
      setLoading(true);
      taskApi
        .get(task._id)
        .then(({ data }) => {
          initForm(data.data.task);
          setActivities(data.data.activities || []);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    } else {
      setForm(emptyForm(initialColumnId || columns[0]?._id));
      setActivities([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, columnId, initialColumnId]);

  useEffect(() => {
    if (!open || !task) return undefined;
    const handler = (activity) => {
      if (String(activity.taskId) !== String(task._id)) return;
      setActivities((current) =>
        current.some((item) => item._id === activity._id) ? current : [...current, activity]
      );
    };
    socket.on('activity:created', handler);
    return () => socket.off('activity:created', handler);
  }, [open, task, socket]);

  const patch = (values) => setForm((current) => ({ ...current, ...values }));

  const applyQuick = async (values) => {
    if (!task) return;
    try {
      const { data } = await taskApi.update(task._id, values);
      onUpdated?.(data.data.task);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not save changes'));
    }
  };

  const handleColumnChange = async (nextColumnId) => {
    patch({ columnId: nextColumnId });
    if (!task) return;
    try {
      const { data } = await taskApi.update(task._id, { columnId: nextColumnId });
      onUpdated?.(data.data.task);
      setForm((current) => ({ ...current, completedAt: data.data.task.completedAt }));
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not move task'));
    }
  };

  const toggleComplete = () => {
    const next = form.completedAt ? null : new Date().toISOString();
    patch({ completedAt: next });
    applyQuick({ completedAt: next });
  };

  const toggleAssignee = (userId) => {
    const currentList = form.assignees;
    const next = currentList.includes(userId)
      ? currentList.filter((id) => id !== userId)
      : [...currentList, userId];
    patch({ assignees: next });
    applyQuick({ assignees: next });
  };

  const handleDueChange = (event) => {
    const raw = event.target.value;
    const next = raw ? new Date(`${raw}T12:00:00`).toISOString() : null;
    patch({ dueDate: next });
    applyQuick({ dueDate: next });
  };

  const handlePriorityChange = (event) => {
    const next = event.target.value;
    patch({ priority: next });
    applyQuick({ priority: next });
  };

  const addLabel = () => {
    const value = labelInput.trim();
    if (!value || form.labels.includes(value)) {
      setLabelInput('');
      return;
    }
    const next = [...form.labels, value];
    patch({ labels: next });
    setLabelInput('');
    applyQuick({ labels: next });
  };

  const removeLabel = (label) => {
    const next = form.labels.filter((item) => item !== label);
    patch({ labels: next });
    applyQuick({ labels: next });
  };

  const addChecklistItem = () => {
    const value = checklistInput.trim();
    if (!value) return;
    const next = [...form.checklist, { text: value, done: false }];
    patch({ checklist: next });
    setChecklistInput('');
    applyQuick({ checklist: next });
  };

  const toggleChecklistItem = (index) => {
    const next = form.checklist.map((item, idx) =>
      idx === index ? { ...item, done: !item.done } : item
    );
    patch({ checklist: next });
    applyQuick({ checklist: next });
  };

  const removeChecklistItem = (index) => {
    const next = form.checklist.filter((_, idx) => idx !== index);
    patch({ checklist: next });
    applyQuick({ checklist: next });
  };

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { data } = await uploadApi.upload(file);
      const next = [...form.attachments, { name: file.name, url: data.data.url }];
      patch({ attachments: next });
      await applyQuick({ attachments: next });
      toast.success('Attachment uploaded');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Upload failed'));
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const removeAttachment = (index) => {
    const next = form.attachments.filter((_, idx) => idx !== index);
    patch({ attachments: next });
    applyQuick({ attachments: next });
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) {
      setError('Task title is required');
      return;
    }
    setSaving(true);
    setError('');

    const payload = {
      title: form.title.trim(),
      description: form.description,
      columnId: form.columnId,
      priority: form.priority,
      dueDate: form.dueDate || null,
      labels: form.labels,
      assignees: form.assignees,
      checklist: form.checklist,
      attachments: form.attachments,
    };

    try {
      if (task) {
        const { data } = await taskApi.update(task._id, payload);
        onUpdated?.(data.data.task);
        toast.success('Task saved');
      } else {
        const { data } = await taskApi.create({ projectId: project._id, ...payload });
        onCreated?.(data.data.task);
        toast.success('Task created');
        onClose();
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save task'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this task? This cannot be undone.')) return;
    try {
      await taskApi.remove(task._id);
      onDeleted?.(task._id);
      toast.success('Task deleted');
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete task'));
    }
  };

  const canDelete = useMemo(() => {
    if (!task) return false;
    if (['owner', 'admin'].includes(project?.role)) return true;
    return String(task.createdById?._id) === String(currentUser?._id);
  }, [task, project, currentUser]);

  const canModerateComments = ['owner', 'admin'].includes(project?.role);
  const checklistDone = form.checklist.filter((item) => item.done).length;
  const checklistPct = form.checklist.length
    ? Math.round((checklistDone / form.checklist.length) * 100)
    : 0;

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isEdit ? 'Task details' : 'New task'}
        className="relative flex h-full w-full max-w-4xl flex-col overflow-y-auto border-l border-slate-200 bg-white shadow-2xl animate-slide-in dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-5 py-3.5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            {project && (
              <span className="flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: project.color || '#6366f1' }}
                />
                {project.name}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {isEdit && (
              <button
                type="button"
                onClick={toggleComplete}
                className={cn(
                  'btn btn-sm',
                  form.completedAt
                    ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
                )}
              >
                <Check className="h-4 w-4" />
                {form.completedAt ? 'Completed' : 'Mark complete'}
              </button>
            )}
            {isEdit && canDelete && (
              <button
                type="button"
                onClick={handleDelete}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                aria-label="Delete task"
                title="Delete task"
              >
                <Trash className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="flex-1">
          <div className="grid gap-6 px-5 py-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-5">
              {error && (
                <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
                  {error}
                </p>
              )}

              <input
                value={form.title}
                onChange={(event) => patch({ title: event.target.value })}
                placeholder="Task title"
                className="w-full rounded-lg border border-transparent bg-transparent px-0 py-1 text-2xl font-bold text-slate-900 outline-none transition placeholder:text-slate-300 focus:border-transparent dark:text-white dark:placeholder:text-slate-600"
                maxLength={200}
                autoFocus={!isEdit}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="task-column">
                    <span className="inline-flex items-center gap-1">Column</span>
                  </label>
                  <select
                    id="task-column"
                    className="input"
                    value={form.columnId}
                    onChange={(event) => handleColumnChange(event.target.value)}
                  >
                    {columns.map((column) => (
                      <option key={column._id} value={column._id}>
                        {column.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="task-priority">
                    <span className="inline-flex items-center gap-1">
                      <Flag className="h-3.5 w-3.5" /> Priority
                    </span>
                  </label>
                  <select
                    id="task-priority"
                    className="input capitalize"
                    value={form.priority}
                    onChange={handlePriorityChange}
                  >
                    {PRIORITIES.map((priority) => (
                      <option key={priority} value={priority} className="capitalize">
                        {priority}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="task-due">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" /> Due date
                    </span>
                  </label>
                  <input
                    id="task-due"
                    type="date"
                    className="input"
                    value={toDateInputValue(form.dueDate)}
                    onChange={handleDueChange}
                  />
                </div>
                <div>
                  <span className="label">Current priority</span>
                  <div className="flex h-10 items-center">
                    <PriorityBadge priority={form.priority} />
                  </div>
                </div>
              </div>

              <div>
                <span className="label">Assignees</span>
                <div className="flex flex-wrap gap-1.5">
                  {members.map((member) => {
                    const id = member.user?._id;
                    const active = form.assignees.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleAssignee(id)}
                        className={cn(
                          'flex items-center gap-1.5 rounded-full border px-2 py-1 text-xs font-medium transition',
                          active
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400/60 dark:bg-indigo-500/15 dark:text-indigo-300'
                            : 'border-slate-200 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:text-slate-300'
                        )}
                      >
                        <Avatar user={member.user} size="xs" />
                        {member.user?.name?.split(' ')[0] || member.user?.username}
                        {active && <Check className="h-3 w-3" />}
                      </button>
                    );
                  })}
                  {members.length === 0 && (
                    <p className="text-xs text-slate-400">No project members.</p>
                  )}
                </div>
              </div>

              <div>
                <span className="label">Labels</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {form.labels.map((label) => (
                    <span
                      key={label}
                      className={cn('chip', 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300')}
                    >
                      {label}
                      <button
                        type="button"
                        onClick={() => removeLabel(label)}
                        className="ml-0.5 rounded-full p-0.5 hover:bg-black/10 dark:hover:bg-white/10"
                        aria-label={`Remove label ${label}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    className="input"
                    placeholder="Add a label and press Enter"
                    value={labelInput}
                    onChange={(event) => setLabelInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        addLabel();
                      }
                    }}
                    maxLength={30}
                  />
                  <button type="button" className="btn-secondary" onClick={addLabel}>
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div>
                <label className="label" htmlFor="task-description">
                  Description
                </label>
                <textarea
                  id="task-description"
                  className="input min-h-[120px] resize-y"
                  value={form.description}
                  onChange={(event) => patch({ description: event.target.value })}
                  placeholder="Add more detail about this task…"
                  maxLength={5000}
                />
              </div>

              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                <div className="mb-2 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
                    <CheckSquare className="h-4 w-4" /> Checklist
                  </span>
                  <span className="text-xs text-slate-400">
                    {checklistDone}/{form.checklist.length}
                  </span>
                </div>
                {form.checklist.length > 0 && (
                  <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-indigo-500 transition-all"
                      style={{ width: `${checklistPct}%` }}
                    />
                  </div>
                )}
                <ul className="space-y-1">
                  {form.checklist.map((item, index) => (
                    <li key={`${item.text}-${index}`} className="group flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleChecklistItem(index)}
                        className={cn(
                          'flex h-4 w-4 shrink-0 items-center justify-center rounded border transition',
                          item.done
                            ? 'border-indigo-500 bg-indigo-500 text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        )}
                        aria-label={item.done ? 'Mark incomplete' : 'Mark complete'}
                      >
                        {item.done && <Check className="h-3 w-3" />}
                      </button>
                      <span
                        className={cn(
                          'flex-1 text-sm text-slate-600 dark:text-slate-300',
                          item.done && 'text-slate-400 line-through dark:text-slate-500'
                        )}
                      >
                        {item.text}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeChecklistItem(index)}
                        className="rounded p-0.5 text-slate-300 opacity-0 transition hover:text-rose-500 group-hover:opacity-100"
                        aria-label="Remove checklist item"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 flex gap-2">
                  <input
                    className="input"
                    placeholder="Add a checklist item"
                    value={checklistInput}
                    onChange={(event) => setChecklistInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        addChecklistItem();
                      }
                    }}
                    maxLength={200}
                  />
                  <button type="button" className="btn-secondary" onClick={addChecklistItem}>
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {isEdit && (
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
                      <Paperclip className="h-4 w-4" /> Attachments
                    </span>
                    <label className="cursor-pointer text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400">
                      {uploading ? 'Uploading…' : 'Upload image'}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        className="hidden"
                        onChange={handleUpload}
                        disabled={uploading}
                      />
                    </label>
                  </div>
                  {form.attachments.length === 0 ? (
                    <p className="text-xs text-slate-400">No attachments yet. Max 5MB images.</p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {form.attachments.map((attachment, index) => (
                        <div
                          key={`${attachment.url}-${index}`}
                          className="group relative overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700"
                        >
                          <img
                            src={attachment.url}
                            alt={attachment.name || 'attachment'}
                            className="h-20 w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => removeAttachment(index)}
                            className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-rose-600 opacity-0 transition group-hover:opacity-100"
                            aria-label="Remove attachment"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                <button type="button" className="btn-secondary" onClick={onClose}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create task'}
                </button>
              </div>
            </div>

            {isEdit && (
              <aside className="space-y-6 lg:border-l lg:border-slate-200 lg:pl-6 dark:lg:border-slate-800">
                {loading ? (
                  <div className="space-y-2">
                    <div className="skeleton h-4 w-1/2" />
                    <div className="skeleton h-4 w-2/3" />
                  </div>
                ) : (
                  <CommentList taskId={task._id} canModerate={canModerateComments} />
                )}

                <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                  <h3 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                    <ActivityIcon className="h-4 w-4" /> Activity
                  </h3>
                  <ActivityList items={activities} />
                </div>
              </aside>
            )}
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
