import { useEffect, useRef, useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import TaskCard from './TaskCard';
import { ChevronLeft, ChevronRight, More, Pencil, Plus, Trash } from './Icons';
import { cn } from '../utils/format';

export default function BoardColumn({
  column,
  tasks,
  onOpenTask,
  onAddTask,
  onRenameColumn,
  onDeleteColumn,
  onMoveColumn,
  canMoveLeft,
  canMoveRight,
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `column:${column._id}`,
    data: { type: 'column', columnId: column._id },
  });

  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(column.title);
  const menuRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    setTitle(column.title);
  }, [column.title]);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  useEffect(() => {
    const onClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const submitRename = () => {
    const next = title.trim();
    setEditing(false);
    if (next && next !== column.title) onRenameColumn?.(column, next);
    else setTitle(column.title);
  };

  const taskIds = tasks.map((task) => task._id);

  return (
    <div className="flex w-72 shrink-0 flex-col rounded-xl border border-slate-200 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/60">
      <div className="flex items-center gap-2 px-3 py-2.5">
        {editing ? (
          <div className="flex flex-1 items-center gap-1">
            <input
              ref={inputRef}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') submitRename();
                if (event.key === 'Escape') {
                  setTitle(column.title);
                  setEditing(false);
                }
              }}
              onBlur={submitRename}
              className="w-full rounded-md border border-indigo-400 bg-white px-2 py-1 text-sm font-semibold text-slate-800 outline-none dark:bg-slate-800 dark:text-white"
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="flex flex-1 items-center gap-2 text-left"
            title="Rename column"
          >
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              {column.title}
            </span>
            <span className="rounded-full bg-slate-200 px-1.5 text-[11px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              {tasks.length}
            </span>
          </button>
        )}

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((current) => !current)}
            className="rounded-md p-1 text-slate-400 transition hover:bg-slate-200 hover:text-slate-600 dark:hover:bg-slate-800"
            aria-label="Column options"
          >
            <More className="h-4 w-4" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 z-30 mt-1 w-44 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg animate-scale-in dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setEditing(true);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Pencil className="h-4 w-4" /> Rename
              </button>
              <button
                type="button"
                disabled={!canMoveLeft}
                onClick={() => {
                  setMenuOpen(false);
                  onMoveColumn?.(column, -1);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <ChevronLeft className="h-4 w-4" /> Move left
              </button>
              <button
                type="button"
                disabled={!canMoveRight}
                onClick={() => {
                  setMenuOpen(false);
                  onMoveColumn?.(column, 1);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <ChevronRight className="h-4 w-4" /> Move right
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onDeleteColumn?.(column);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-sm text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
              >
                <Trash className="h-4 w-4" /> Delete
              </button>
            </div>
          )}
        </div>
      </div>

      <div
        ref={setNodeRef}
        className={cn(
          'flex-1 space-y-2 overflow-y-auto px-2 pb-2 transition-colors',
          isOver && 'rounded-lg bg-indigo-50/70 dark:bg-indigo-500/5'
        )}
        style={{ minHeight: 80 }}
      >
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard key={task._id} task={task} onOpen={onOpenTask} />
          ))}
        </SortableContext>

        {tasks.length === 0 && (
          <div className="flex h-20 items-center justify-center rounded-lg border border-dashed border-slate-300 text-xs text-slate-400 dark:border-slate-700">
            Drop tasks here
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => onAddTask?.(column)}
        className="m-2 flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-200 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
      >
        <Plus className="h-4 w-4" /> Add task
      </button>
    </div>
  );
}
