import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  Hash,
  Heart,
  RefreshCw,
  SearchX,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useInfiniteList } from '../hooks/useInfiniteList.js';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll.js';
import { postService } from '../services/postService.js';
import { searchService } from '../services/searchService.js';
import PostCard from '../components/PostCard.jsx';
import UserCard from '../components/UserCard.jsx';
import SearchBar from '../components/SearchBar.jsx';
import { Button, EmptyState, PostSkeleton, Skeleton, Spinner } from '../components/ui.jsx';
import { formatCount, timeAgo } from '../utils/format.js';

const FeedList = ({ list, onDeleted, emptyTitle, emptyDescription }) => {
  const { loadMore, hasMore, loading, initialLoading, error, refresh, items } = list;
  const sentinelRef = useInfiniteScroll(loadMore, hasMore && !loading && !initialLoading);

  if (initialLoading) {
    return (
      <div className="space-y-4">
        <PostSkeleton />
        <PostSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <EmptyState
        icon={RefreshCw}
        title="Something went wrong"
        description={error}
        action={<Button onClick={() => refresh()}>Try again</Button>}
      />
    );
  }

  if (!items.length) {
    return (
      <EmptyState icon={Compass} title={emptyTitle} description={emptyDescription} />
    );
  }

  return (
    <div className="space-y-4">
      {items.map((post) => (
        <PostCard key={post._id} post={post} onDeleted={onDeleted} />
      ))}
      <div ref={sentinelRef} className="h-2" />
      {loading && !initialLoading ? (
        <div className="flex justify-center py-3">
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
  );
};

const SearchResults = ({ query }) => {
  const [data, setData] = useState({ users: [], posts: [], tags: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    searchService
      .search(query)
      .then((result) => {
        if (!active) return;
        setData(result);
      })
      .catch(() => {
        if (active) setError('Could not search right now. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query]);

  const total = data.users.length + data.posts.length + data.tags.length;

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="card space-y-3 p-5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
        <PostSkeleton />
      </div>
    );
  }

  if (error) {
    return <EmptyState icon={SearchX} title="Search failed" description={error} />;
  }

  if (!total) {
    return (
      <EmptyState
        icon={SearchX}
        title={`No results for “${query}”`}
        description="Try a different name, username, keyword or hashtag."
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between px-1">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          Results for “{query}”
        </h2>
        <span className="text-xs text-slate-400">{total} matches</span>
      </div>

      {data.tags.length ? (
        <div className="card p-4">
          <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
            <Hash className="h-3.5 w-3.5" /> Tags
          </h3>
          <div className="flex flex-wrap gap-2">
            {data.tags.map((item) => (
              <Link key={item.tag} to={`/explore?tag=${item.tag}`} className="chip">
                #{item.tag} <span className="text-[10px] text-slate-400">{item.count}</span>
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      {data.users.length ? (
        <div className="card p-4">
          <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
            <Users className="h-3.5 w-3.5" /> People
          </h3>
          <div className="space-y-4">
            {data.users.map((user) => (
              <UserCard key={user._id} user={user} />
            ))}
          </div>
        </div>
      ) : null}

      {data.posts.length ? (
        <div className="space-y-4">
          <h3 className="flex items-center gap-1.5 px-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
            <Sparkles className="h-3.5 w-3.5" /> Posts
          </h3>
          {data.posts.map((post) => (
            <PostCard key={post._id} post={post} />
          ))}
        </div>
      ) : null}
    </div>
  );
};

const TagFeed = ({ tag }) => {
  const list = useInfiniteList(
    (page) =>
      postService
        .byTag(tag, page, 10)
        .then((data) => ({ items: data.posts, hasMore: data.hasMore })),
    [tag],
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <div>
          <h2 className="flex items-center gap-2 font-display text-xl font-bold text-slate-900 dark:text-white">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-500/10 text-brand-500">
              <Hash className="h-5 w-5" />
            </span>
            #{tag}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Posts tagged with #{tag}
          </p>
        </div>
        <Link to="/explore">
          <Button variant="ghost" size="sm">
            Clear
          </Button>
        </Link>
      </div>

      <FeedList
        list={list}
        emptyTitle={`No posts with #${tag} yet`}
        emptyDescription="Be the first to post with this hashtag and start the conversation."
      />
    </div>
  );
};

const Discover = () => {
  const [trending, setTrending] = useState({ posts: [], tags: [] });
  const [trendingLoading, setTrendingLoading] = useState(true);

  const list = useInfiniteList(
    (page) =>
      postService
        .explore(page, 10)
        .then((data) => ({ items: data.posts, hasMore: data.hasMore })),
    [],
  );

  useEffect(() => {
    let active = true;
    postService
      .trending(5)
      .then((data) => {
        if (active) setTrending(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setTrendingLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-5">
      <section className="card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 dark:border-white/10">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-accent-500/10 text-accent-500">
            <TrendingUp className="h-4 w-4" />
          </span>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Trending hashtags</h2>
        </div>
        <div className="flex flex-wrap gap-2 p-4">
          {trendingLoading ? (
            Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-7 w-20 rounded-full" />
            ))
          ) : trending.tags?.length ? (
            trending.tags.map((item) => (
              <Link key={item.tag} to={`/explore?tag=${item.tag}`} className="chip">
                <Hash className="h-3 w-3" /> {item.tag}
                <span className="text-[10px] text-slate-400">{item.count}</span>
              </Link>
            ))
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Trending tags will appear as people post with hashtags.
            </p>
          )}
        </div>
      </section>

      {trending.posts?.length ? (
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-white/10">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <Sparkles className="h-4 w-4 text-brand-500" /> Trending posts
            </h2>
            <span className="text-[11px] text-slate-400">Last 14 days</span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-white/10">
            {trending.posts.slice(0, 3).map((post, index) => (
              <Link
                key={post._id}
                to={`/posts/${post._id}`}
                className="flex items-start gap-3 px-4 py-3 transition hover:bg-slate-50 dark:hover:bg-white/5"
              >
                <span className="mt-0.5 font-display text-lg font-bold text-slate-300 dark:text-slate-600">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm text-slate-700 dark:text-slate-200">
                    {post.content || 'Photo post'}
                  </p>
                  <p className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
                    <span>@{post.author?.username}</span>
                    <span>·</span>
                    <span>{timeAgo(post.createdAt)}</span>
                    <span className="inline-flex items-center gap-0.5">
                      <Heart className="h-3 w-3" /> {formatCount(post.likeCount)}
                    </span>
                  </p>
                </div>
                <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-300" />
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <div className="flex items-center justify-between px-1">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          Fresh from the sphere
        </h2>
      </div>

      <FeedList
        list={list}
        emptyTitle="No posts to explore yet"
        emptyDescription="Be the first to share something with the community."
      />
    </div>
  );
};

const Explore = () => {
  const [searchParams] = useSearchParams();
  const query = (searchParams.get('q') || '').trim();
  const tag = (searchParams.get('tag') || '').trim().toLowerCase();

  return (
    <div className="space-y-5">
      <div className="px-2 sm:px-0">
        <h1 className="flex items-center gap-2 font-display text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
          <Compass className="h-5 w-5 text-brand-500" /> Explore
        </h1>
        <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
          Discover people, posts and trending conversations.
        </p>
        <SearchBar initialQuery={query || (tag ? `#${tag}` : '')} placeholder="Search people, posts or #tags" />
      </div>

      {query ? (
        <SearchResults query={query} />
      ) : tag ? (
        <TagFeed tag={tag} />
      ) : (
        <Discover />
      )}
    </div>
  );
};

export default Explore;
