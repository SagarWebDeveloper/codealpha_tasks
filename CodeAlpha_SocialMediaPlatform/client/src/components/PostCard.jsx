import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Bookmark,
  Flag,
  Heart,
  Link2,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Share2,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { postService } from '../services/postService.js';
import { getErrorMessage, assetUrl } from '../services/api.js';
import Avatar from './Avatar.jsx';
import RichText from './RichText.jsx';
import CommentSection from './CommentSection.jsx';
import ReportModal from './ReportModal.jsx';
import { Button, IconButton, Modal, Textarea } from './ui.jsx';
import { cn, formatCount, timeAgo } from '../utils/format.js';

export const PostCard = ({ post: initialPost, detail = false, onDeleted }) => {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const menuRef = useRef(null);

  const [post, setPost] = useState(initialPost);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showComments, setShowComments] = useState(Boolean(detail));
  const [editOpen, setEditOpen] = useState(false);
  const [editContent, setEditContent] = useState(initialPost?.content || '');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [lightbox, setLightbox] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const handleClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  if (!post) return null;

  const author = post.author;
  const isOwner = String(author?._id) === String(user?._id);
  const canManage = isOwner || isAdmin;

  const toggleLike = async () => {
    if (busy) return;
    setBusy(true);
    const wasLiked = post.isLiked;
    setPost((current) => ({
      ...current,
      isLiked: !wasLiked,
      likeCount: Math.max(0, (current.likeCount || 0) + (wasLiked ? -1 : 1)),
    }));

    try {
      const data = wasLiked ? await postService.unlike(post._id) : await postService.like(post._id);
      setPost((current) => ({ ...current, isLiked: data.liked, likeCount: data.likeCount }));
    } catch (error) {
      setPost((current) => ({
        ...current,
        isLiked: wasLiked,
        likeCount: Math.max(0, (current.likeCount || 0) + (wasLiked ? 1 : -1)),
      }));
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const toggleBookmark = async () => {
    if (busy) return;
    setBusy(true);
    const wasBookmarked = post.isBookmarked;
    setPost((current) => ({ ...current, isBookmarked: !wasBookmarked }));

    try {
      const data = wasBookmarked
        ? await postService.unbookmark(post._id)
        : await postService.bookmark(post._id);
      setPost((current) => ({
        ...current,
        isBookmarked: data.bookmarked,
        bookmarkCount: data.bookmarkCount,
      }));
      toast.success(data.bookmarked ? 'Saved to bookmarks' : 'Removed from bookmarks');
    } catch (error) {
      setPost((current) => ({ ...current, isBookmarked: wasBookmarked }));
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const share = async () => {
    const url = `${window.location.origin}/posts/${post._id}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${author?.name} on ConnectSphere`,
          text: post.content?.slice(0, 100) || 'Check out this post on ConnectSphere',
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success('Link copied to clipboard');
      }
    } catch {
      // user cancelled share
    }
  };

  const saveEdit = async () => {
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('content', editContent.trim());
      const data = await postService.update(post._id, formData);
      setPost(data.post);
      setEditOpen(false);
      toast.success('Post updated');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    try {
      await postService.remove(post._id);
      toast.success('Post deleted');
      setDeleteOpen(false);
      onDeleted?.(post._id);
      if (detail) navigate('/home');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="card overflow-hidden">
      <header className="flex items-start gap-3 px-4 pt-4 sm:px-5">
        <Avatar user={author} size="md" link />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Link
              to={`/u/${author?.username}`}
              className="truncate text-sm font-semibold text-slate-900 hover:text-brand-600 dark:text-white dark:hover:text-brand-300"
            >
              {author?.name}
            </Link>
            {author?.role === 'admin' ? (
              <span className="rounded-full bg-brand-500/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-600 dark:text-brand-300">
                Admin
              </span>
            ) : null}
          </div>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">
            @{author?.username} · {timeAgo(post.createdAt)}
            {post.isEdited ? ' · edited' : ''}
          </p>
        </div>

        <div ref={menuRef} className="relative">
          <IconButton label="Post options" size="sm" onClick={() => setMenuOpen((open) => !open)}>
            <MoreHorizontal className="h-5 w-5" />
          </IconButton>

          {menuOpen ? (
            <div className="absolute right-0 top-9 z-30 w-52 animate-scale-in overflow-hidden rounded-xl border border-slate-200 bg-white py-1 text-sm shadow-xl dark:border-white/10 dark:bg-slate-900">
              {canManage ? (
                <>
                  {isOwner ? (
                    <button
                      type="button"
                      onClick={() => {
                        setEditContent(post.content);
                        setEditOpen(true);
                        setMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2.5 px-3.5 py-2 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
                    >
                      <Pencil className="h-4 w-4" /> Edit post
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteOpen(true);
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-4 w-4" /> Delete post
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setReportOpen(true);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3.5 py-2 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
                >
                  <Flag className="h-4 w-4" /> Report post
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  share();
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
              >
                <Link2 className="h-4 w-4" /> Copy link
              </button>
            </div>
          ) : null}
        </div>
      </header>

      {post.content ? (
        <div className="px-4 pt-3 sm:px-5">
          <RichText
            text={post.content}
            className={cn(
              'text-[15px] leading-relaxed text-slate-800 dark:text-slate-100',
              !detail && 'line-clamp-[10]',
            )}
          />
        </div>
      ) : null}

      {post.media?.length ? (
        <div
          className={cn(
            'mt-3 grid gap-1 px-0 sm:px-0',
            post.media.length === 1 ? 'grid-cols-1' : 'grid-cols-2',
          )}
        >
          {post.media.map((media, index) => (
            <button
              key={media.url || index}
              type="button"
              onClick={() => setLightbox(media.url)}
              className={cn(
                'group relative overflow-hidden bg-slate-100 dark:bg-white/5',
                post.media.length === 1 ? 'max-h-[560px]' : 'aspect-square',
              )}
              aria-label="Open image"
            >
              <img
                src={assetUrl(media.url)}
                alt={`Post media ${index + 1}`}
                loading="lazy"
                className={cn(
                  'w-full object-cover transition duration-500 group-hover:scale-[1.02]',
                  post.media.length === 1 ? 'max-h-[560px]' : 'h-full',
                )}
              />
            </button>
          ))}
        </div>
      ) : null}

      <div className="flex items-center justify-between px-3 py-2.5 sm:px-4">
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={toggleLike}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-sm font-medium transition',
              post.isLiked
                ? 'text-rose-500'
                : 'text-slate-500 hover:bg-rose-50 hover:text-rose-500 dark:text-slate-400 dark:hover:bg-rose-500/10',
            )}
            aria-pressed={post.isLiked}
            aria-label={post.isLiked ? 'Unlike post' : 'Like post'}
          >
            <Heart className={cn('h-5 w-5 transition', post.isLiked && 'scale-110 fill-current')} />
            <span className="tabular-nums">{formatCount(post.likeCount || 0)}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowComments((open) => !open)}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-sm font-medium text-slate-500 transition hover:bg-brand-500/10 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-300"
            aria-expanded={showComments}
            aria-label="Toggle comments"
          >
            <MessageCircle className="h-5 w-5" />
            <span className="tabular-nums">{formatCount(post.commentCount || 0)}</span>
          </button>

          <button
            type="button"
            onClick={toggleBookmark}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-sm font-medium transition',
              post.isBookmarked
                ? 'text-brand-600 dark:text-brand-300'
                : 'text-slate-500 hover:bg-brand-500/10 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-300',
            )}
            aria-pressed={post.isBookmarked}
            aria-label={post.isBookmarked ? 'Remove bookmark' : 'Bookmark post'}
          >
            <Bookmark className={cn('h-5 w-5', post.isBookmarked && 'fill-current')} />
          </button>
        </div>

        <button
          type="button"
          onClick={share}
          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
          aria-label="Share post"
        >
          <Share2 className="h-5 w-5" />
          <span className="hidden text-xs sm:inline">Share</span>
        </button>
      </div>

      {showComments ? (
        <CommentSection
          postId={post._id}
          postAuthorId={author?._id}
          onCountChange={(count) => setPost((current) => ({ ...current, commentCount: count }))}
        />
      ) : null}

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Edit post"
        description="You can update the text of your post."
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button loading={saving} onClick={saveEdit} disabled={!editContent.trim() && !post.media?.length}>
              Save changes
            </Button>
          </>
        }
      >
        <Textarea
          value={editContent}
          onChange={(event) => setEditContent(event.target.value.slice(0, 2200))}
          maxLength={2200}
          label="Post content"
          hint={`${2200 - editContent.length} characters remaining`}
        />
      </Modal>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete this post?"
        description="This action cannot be undone. All likes and comments will be removed."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" loading={saving} onClick={remove}>
              Delete post
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-500 dark:text-slate-400">
          “{post.content?.slice(0, 140) || 'Photo post'}”
        </p>
      </Modal>

      <ReportModal open={reportOpen} onClose={() => setReportOpen(false)} postId={post._id} />

      <Modal open={Boolean(lightbox)} onClose={() => setLightbox(null)} size="xl">
        {lightbox ? (
          <img src={assetUrl(lightbox)} alt="Post media" className="max-h-[75vh] w-full rounded-xl object-contain" />
        ) : null}
      </Modal>
    </article>
  );
};

export default PostCard;
