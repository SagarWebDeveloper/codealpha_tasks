import { useEffect, useState } from 'react';
import Avatar from './Avatar';
import { Send, Trash } from './Icons';
import { commentApi, taskApi } from '../api';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { cn, relativeTime } from '../utils/format';

const renderText = (text) =>
  text.split(/(@[a-zA-Z0-9_]+)/g).map((part, index) =>
    part.startsWith('@') ? (
      <span key={index} className="font-semibold text-indigo-600 dark:text-indigo-400">
        {part}
      </span>
    ) : (
      <span key={index}>{part}</span>
    )
  );

export default function CommentList({ taskId, canModerate = false }) {
  const { user } = useAuth();
  const { socket } = useSocket();
  const toast = useToast();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    taskApi
      .comments(taskId)
      .then(({ data }) => {
        if (active) setComments(data.data.comments);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [taskId]);

  useEffect(() => {
    if (!taskId) return undefined;

    const handleCreated = (comment) => {
      if (String(comment.taskId) !== String(taskId)) return;
      setComments((current) =>
        current.some((item) => item._id === comment._id) ? current : [...current, comment]
      );
    };
    const handleDeleted = (payload) => {
      if (String(payload.taskId) !== String(taskId)) return;
      setComments((current) => current.filter((item) => item._id !== payload._id));
    };

    socket.on('comment:created', handleCreated);
    socket.on('comment:deleted', handleDeleted);
    return () => {
      socket.off('comment:created', handleCreated);
      socket.off('comment:deleted', handleDeleted);
    };
  }, [taskId, socket]);

  const submit = async (event) => {
    event.preventDefault();
    const value = text.trim();
    if (!value || submitting) return;
    setSubmitting(true);
    try {
      const { data } = await taskApi.addComment(taskId, { text: value });
      setComments((current) =>
        current.some((item) => item._id === data.data.comment._id)
          ? current
          : [...current, data.data.comment]
      );
      setText('');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not add comment'));
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async (comment) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await commentApi.remove(comment._id);
      setComments((current) => current.filter((item) => item._id !== comment._id));
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not delete comment'));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          Comments <span className="text-slate-400">({comments.length})</span>
        </h3>
      </div>

      {loading ? (
        <div className="space-y-3">
          <div className="skeleton h-4 w-2/3" />
          <div className="skeleton h-4 w-1/2" />
        </div>
      ) : comments.length === 0 ? (
        <p className="text-sm text-slate-400">No comments yet. Start the conversation.</p>
      ) : (
        <ul className="space-y-4">
          {comments.map((comment) => {
            const isAuthor = String(comment.authorId?._id) === String(user?._id);
            return (
              <li key={comment._id} className="group flex gap-2.5">
                <Avatar user={comment.authorId} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {comment.authorId?.name || 'Unknown'}
                    </span>
                    <span className="text-xs text-slate-400">
                      {relativeTime(comment.createdAt)}
                    </span>
                    {(isAuthor || canModerate) && (
                      <button
                        type="button"
                        onClick={() => remove(comment)}
                        className="ml-auto rounded p-1 text-slate-300 opacity-0 transition hover:bg-rose-50 hover:text-rose-500 group-hover:opacity-100 dark:hover:bg-rose-500/10"
                        aria-label="Delete comment"
                      >
                        <Trash className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-slate-600 dark:text-slate-300">
                    {renderText(comment.text)}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={submit} className="flex items-end gap-2">
        <Avatar user={user} size="sm" />
        <div className="flex-1">
          <textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                submit(event);
              }
            }}
            rows={2}
            placeholder="Write a comment… use @username to mention someone"
            className="input resize-none text-sm"
          />
        </div>
        <button
          type="submit"
          className="btn-primary btn-sm h-10"
          disabled={submitting || !text.trim()}
          aria-label="Send comment"
        >
          <Send className={cn('h-4 w-4', submitting && 'animate-pulse')} />
        </button>
      </form>
    </div>
  );
}
