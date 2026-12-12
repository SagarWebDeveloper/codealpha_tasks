import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Compass } from 'lucide-react';
import { useInfiniteList } from '../hooks/useInfiniteList.js';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll.js';
import { postService } from '../services/postService.js';
import PostCard from '../components/PostCard.jsx';
import { Button, EmptyState, PostSkeleton, Spinner } from '../components/ui.jsx';

const Bookmarks = () => {
  const bookmarks = useInfiniteList(
    (page) =>
      postService
        .bookmarks(page, 10)
        .then((data) => ({ items: data.posts, hasMore: data.hasMore })),
    [],
  );

  const { loadMore, hasMore, loading } = bookmarks;
  const sentinelRef = useInfiniteScroll(
    loadMore,
    hasMore && !loading && !bookmarks.initialLoading,
  );

  const removePost = useCallback(
    (postId) => bookmarks.setItems((current) => current.filter((post) => post._id !== postId)),
    [bookmarks],
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="px-2 sm:px-0">
        <h1 className="flex items-center gap-2 font-display text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
          <Bookmark className="h-5 w-5 text-brand-500" /> Bookmarks
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Posts you saved to revisit later.
        </p>
      </div>

      {bookmarks.initialLoading ? (
        <div className="space-y-4">
          <PostSkeleton />
          <PostSkeleton />
        </div>
      ) : bookmarks.error ? (
        <EmptyState
          icon={Bookmark}
          title="Could not load bookmarks"
          description={bookmarks.error}
          action={<Button onClick={() => bookmarks.refresh()}>Try again</Button>}
        />
      ) : bookmarks.items.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="Nothing saved yet"
          description="Tap the bookmark icon on any post and it will appear here for later."
          action={
            <Link to="/explore">
              <Button>
                <Compass className="h-4 w-4" /> Discover posts
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookmarks.items.map((post) => (
            <PostCard key={post._id} post={post} onDeleted={removePost} />
          ))}

          <div ref={sentinelRef} className="h-2" />

          {loading && !bookmarks.initialLoading ? (
            <div className="flex justify-center py-4">
              <Spinner />
            </div>
          ) : null}

          {hasMore && !loading ? (
            <div className="flex justify-center">
              <Button variant="ghost" size="sm" onClick={loadMore}>
                Load more
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};

export default Bookmarks;
