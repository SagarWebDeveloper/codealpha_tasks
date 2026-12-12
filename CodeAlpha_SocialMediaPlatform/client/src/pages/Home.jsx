import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Compass, RefreshCw, Sparkles, Users } from 'lucide-react';
import { useInfiniteList } from '../hooks/useInfiniteList.js';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll.js';
import { postService } from '../services/postService.js';
import PostComposer from '../components/PostComposer.jsx';
import PostCard from '../components/PostCard.jsx';
import { Button, EmptyState, PostSkeleton, Spinner } from '../components/ui.jsx';

const Home = () => {
  const feed = useInfiniteList(
    (page) => postService.feed(page, 10).then((data) => ({ items: data.posts, hasMore: data.hasMore })),
    [],
  );

  const { loadMore, hasMore, loading } = feed;
  const sentinelRef = useInfiniteScroll(loadMore, hasMore && !loading && !feed.initialLoading);

  const addPost = useCallback(
    (post) => {
      feed.setItems((current) => [post, ...current]);
    },
    [feed],
  );

  const removePost = useCallback(
    (postId) => {
      feed.setItems((current) => current.filter((post) => post._id !== postId));
    },
    [feed],
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex items-center justify-between px-2 sm:px-0">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
            Home
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Your personalized sphere</p>
        </div>
        <button
          type="button"
          onClick={() => feed.refresh()}
          disabled={feed.initialLoading || feed.loading}
          className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-white/10"
        >
          <RefreshCw className={feed.loading ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'} />
          Refresh
        </button>
      </div>

      <PostComposer onCreated={addPost} />

      {feed.initialLoading ? (
        <div className="space-y-4">
          <PostSkeleton />
          <PostSkeleton />
          <PostSkeleton />
        </div>
      ) : feed.error ? (
        <EmptyState
          icon={RefreshCw}
          title="Could not load your feed"
          description={feed.error}
          action={<Button onClick={() => feed.refresh()}>Try again</Button>}
        />
      ) : feed.items.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="Your feed is quiet"
          description="Follow a few creators or explore trending posts to fill your sphere with fresh ideas."
          action={
            <div className="flex gap-2">
              <Link to="/explore">
                <Button>
                  <Compass className="h-4 w-4" /> Explore posts
                </Button>
              </Link>
              <Link to="/explore">
                <Button variant="outline">
                  <Users className="h-4 w-4" /> Find people
                </Button>
              </Link>
            </div>
          }
        />
      ) : (
        <div className="space-y-4">
          {feed.items.map((post) => (
            <PostCard key={post._id} post={post} onDeleted={removePost} />
          ))}

          <div ref={sentinelRef} className="h-2" />

          {feed.loading && !feed.initialLoading ? (
            <div className="flex justify-center py-4">
              <Spinner />
            </div>
          ) : null}

          {!hasMore && feed.items.length > 0 ? (
            <p className="py-4 text-center text-xs text-slate-400">
              You are all caught up. Time to post something!
            </p>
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

export default Home;
