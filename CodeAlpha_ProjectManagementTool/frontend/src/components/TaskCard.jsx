import { useRef } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Avatar from './Avatar';
import { LabelChip, PriorityBadge } from './Badges';
import { CheckCircle, CheckSquare, Message, Paperclip } from './Icons';
import { cn, dueMeta } from '../utils/format';

export default function TaskCard({ task, onOpen }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task._id,
    data: { type: 'task', columnId: task.columnId },
  });

  const pointerStart = useRef(null);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const checklist = task.checklist || [];
  const doneCount = checklist.filter((item) => item.done).length;
  const due = dueMeta(task);
  const assignees = task.assignees || [];

  const handleClick = (event) => {
    const start = pointerStart.current;
    if (start) {
      const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
      if (moved > 6) return;
    }
    onOpen?.(task);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onPointerDownCapture={(event) => {
        pointerStart.current = { x: event.clientX, y: event.clientY };
      }}
      onClick={handleClick}
      className={cn(
        'group cursor-grab rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition hover:border-indigo-300 hover:shadow-md active:cursor-grabbing dark:border-slate-700 dark:bg-slate-800 dark:hover:border-indigo-500/50',
        isDragging && 'opacity-40',
        task.completedAt && 'opacity-80'
      )}
    >
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        {task.priority && <PriorityBadge priority={task.priority} />}
        {(task.labels || []).slice(0, 3).map((label) => (
          <LabelChip key={label}>{label}</LabelChip>
        ))}
      </div>

      <div className="flex items-start gap-1.5">
        {task.completedAt && <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />}
        <p
          className={cn(
            'text-sm font-medium leading-snug text-slate-800 dark:text-slate-100',
            task.completedAt && 'line-through decoration-slate-400/70'
          )}
        >
          {task.title}
        </p>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          {due && <span className={cn('font-medium', due.tone)}>{due.label}</span>}
          {checklist.length > 0 && (
            <span className="inline-flex items-center gap-1">
              <CheckSquare className="h-3.5 w-3.5" />
              {doneCount}/{checklist.length}
            </span>
          )}
          {(task.attachments || []).length > 0 && (
            <span className="inline-flex items-center gap-1">
              <Paperclip className="h-3.5 w-3.5" />
              {task.attachments.length}
            </span>
          )}
        </div>

        {assignees.length > 0 && (
          <div className="flex -space-x-1.5">
            {assignees.slice(0, 3).map((assignee) => (
              <Avatar key={assignee._id} user={assignee} size="xs" ring />
            ))}
            {assignees.length > 3 && (
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-[10px] font-bold text-slate-600 ring-2 ring-white dark:bg-slate-700 dark:text-slate-200 dark:ring-slate-800">
                +{assignees.length - 3}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
