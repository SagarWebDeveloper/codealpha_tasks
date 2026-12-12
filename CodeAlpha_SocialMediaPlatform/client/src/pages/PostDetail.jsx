import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, FileQuestion } from 'lucide-react';
import { postService } from '../services/postService.js';
import { getErrorMessage } from '../services/api.js';
import PostCard from '../components/PostCard.jsx';
import { Button, EmptyState, PostSkeleton } from '../components/ui.jsx';

const PostDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    postService
      .get(id)
      .then((data) => {
        if (active) setPost(data.post);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Post not found'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-2 sm:px-0">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-brand-600 dark:text-slate-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back
      </button>

      {loading ? (
        <PostSkeleton />
      ) : error || !post ? (
        <EmptyState
          icon={FileQuestion}
          title="Post not available"
          description={error || 'This post may have been deleted or is no longer public.'}
          action={
            <Link to="/home">
              <Button>Back to feed</Button>
            </Link>
          }
        />
      ) : (
        <PostCard post={post} detail />
      )}
    </div>
  );
};

export default PostDetail;
