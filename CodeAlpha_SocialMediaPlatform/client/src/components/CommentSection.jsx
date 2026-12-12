import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Send, Trash2, MessageCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { postService } from '../services/postService.js';
import { getErrorMessage } from '../services/api.js';
import Avatar from './Avatar.jsx';
import RichText from './RichText.jsx';
import { Button, Spinner } from './ui.jsx';
import { timeAgo } from '../utils/format.js';

export const CommentSection = ({ postId, postAuthorId, onCountChange }) => {
  const { user, isAdmin } = useAuth();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmId, setConfirmId] = useState(null);
  const inputRef = useRef(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    postService
      .comments(postId, 1)
      .then((data) => {
        if (!active) return;
        setComments(data.comments || []);
        setHasMore(Boolean(data.hasMore));
        setPage(1);
      })
      .catch((error) => {
        if (active) toast.error(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [postId]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const data = await postService.comments(postId, page + 1);
      setComments((current) => [...(data.comments || []), ...current]);
      setHasMore(Boolean(data.hasMore));
      setPage((current) => current + 1);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoadingMore(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    const content = text.trim();
    if (!content) return;
    setSubmitting(true);
    try {
      const data = await postService.addComment(postId, content);
      setComments((current) => [...current, data.comment]);
      setText('');
      onCountChange?.(data.commentCount);
      toast.success('Comment added');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async (id) => {
    try {
      const data = await postService.deleteComment(id);
      setComments((current) => current.filter((comment) => comment._id !== id));
      setConfirmId(null);
      onCountChange?.(data.commentCount);
      toast.success('Comment deleted');
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  return (
    <div className="border-t border-slate-100 px-4 py-4 dark:border-white/10 sm:px-5">
      {loading ? (
        <div className="flex items-center justify-center py-6">
          <Spinner />
        </div>
      ) : (
        <div className="space-y-4">
          {comments.length === 0 ? (
            <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500 dark:bg-white/5 dark:text-slate-400">
              <MessageCircle className="h-4 w-4" />
              No comments yet — start the conversation.
            </div>
          ) : null}

          {hasMore ? (
            <button
              type="button"
              onClick={loadMore}
              disabled={loadingMore}
              className="text-xs font-semibold text-brand-600 hover:underline disabled:opacity-60 dark:text-brand-300"
            >
              {loadingMore ? 'Loading…' : 'View earlier comments'}
            </button>
          ) : null}

          {comments.map((comment) => {
            const canDelete =
              String(comment.author?._id) === String(user?._id) ||
              String(postAuthorId) === String(user?._id) ||
              isAdmin;

            return (
              <div key={comment._id} className="flex gap-3">
                <Avatar user={comment.author} size="sm" link />
                <div className="min-w-0 flex-1">
                  <div className="rounded-2xl bg-slate-50 px-3.5 py-2.5 dark:bg-white/5">
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/u/${comment.author?.username}`}
                        className="text-sm font-semibold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-300"
                      >
                        {comment.author?.name}
                      </Link>
                      <span className="text-[11px] text-slate-400">{timeAgo(comment.createdAt)}</span>
                    </div>
                    <RichText
                      text={comment.content}
                      className="mt-0.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200"
                    />
                  </div>

                  {canDelete ? (
                    confirmId === comment._id ? (
                      <div className="mt-1.5 flex items-center gap-2 animate-fade-in">
                        <span className="text-[11px] text-slate-500">Delete this comment?</span>
                        <button
                          type="button"
                          onClick={() => remove(comment._id)}
                          className="text-[11px] font-semibold text-rose-500 hover:underline"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmId(null)}
                          className="text-[11px] font-semibold text-slate-500 hover:underline"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmId(comment._id)}
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 transition hover:text-rose-500"
                      >
                        <Trash2 className="h-3 w-3" /> Delete
                      </button>
                    )
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <form onSubmit={submit} className="mt-4 flex items-end gap-2">
        <Avatar user={user} size="sm" />
        <input
          ref={inputRef}
          value={text}
          onChange={(event) => setText(event.target.value.slice(0, 1000))}
          placeholder="Write a comment…"
          aria-label="Write a comment"
          className="input-field h-10 rounded-full py-2"
        />
        <Button
          type="submit"
          size="sm"
          loading={submitting}
          disabled={!text.trim()}
          className="h-10 w-10 shrink-0 rounded-full px-0"
          aria-label="Send comment"
        >
          {!submitting ? <Send className="h-4 w-4" /> : null}
        </Button>
      </form>
    </div>
  );
};

export default CommentSection;
