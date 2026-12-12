import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  CalendarDays,
  Camera,
  Globe,
  Link2,
  MapPin,
  MessageSquare,
  Pencil,
  UserRound,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useInfiniteList } from '../hooks/useInfiniteList.js';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll.js';
import { userService } from '../services/userService.js';
import { messageService } from '../services/messageService.js';
import { getErrorMessage, assetUrl } from '../services/api.js';
import Avatar from '../components/Avatar.jsx';
import PostCard from '../components/PostCard.jsx';
import FollowButton from '../components/FollowButton.jsx';
import UserCard from '../components/UserCard.jsx';
import { Button, EmptyState, PostSkeleton, Skeleton, Spinner } from '../components/ui.jsx';
import { formatCount, formatDate } from '../utils/format.js';

const FollowList = ({ username, type }) => {
  const list = useInfiniteList(
    (page) =>
      (type === 'followers' ? userService.followers(username, page) : userService.following(username, page)).then(
        (data) => ({ items: data.users, hasMore: data.hasMore }),
      ),
    [username, type],
  );
  const sentinelRef = useInfiniteScroll(list.loadMore, list.hasMore && !list.loading && !list.initialLoading);

  if (list.initialLoading) {
    return (
      <div className="card space-y-4 p-5">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex items-center gap-3">
            <Skeleton className="h-11 w-11 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-40" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!list.items.length) {
    return (
      <EmptyState
        icon={Users}
        title={type === 'followers' ? 'No followers yet' : 'Not following anyone yet'}
        description={
          type === 'followers'
            ? 'When people follow this profile, they will appear here.'
            : 'Follow interesting people and they will show up here.'
        }
      />
    );
  }

  return (
    <div className="card p-5">
      <div className="space-y-5">
        {list.items.map((person) => (
          <UserCard
            key={person._id}
            user={person}
            onChange={(data) =>
              list.setItems((current) =>
                current.map((item) =>
                  item._id === person._id
                    ? { ...item, isFollowing: data.following, followersCount: data.followersCount }
                    : item,
                ),
              )
            }
          />
        ))}
        <div ref={sentinelRef} className="h-1" />
        {list.loading ? (
          <div className="flex justify-center py-2">
            <Spinner />
          </div>
        ) : null}
        {list.hasMore && !list.loading ? (
          <div className="flex justify-center">
            <Button variant="ghost" size="sm" onClick={list.loadMore}>
              Load more
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
};

const Profile = () => {
  const { username } = useParams();
  const navigate = useNavigate();
  const { user: me } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('posts');
  const [startingChat, setStartingChat] = useState(false);
  const profileRef = useRef(null);

  const posts = useInfiniteList(
    (page) =>
      userService
        .getUserPosts(username, page, 10)
        .then((data) => ({ items: data.posts, hasMore: data.hasMore })),
    [username],
  );
  const postsSentinel = useInfiniteScroll(
    posts.loadMore,
    posts.hasMore && !posts.loading && !posts.initialLoading,
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setTab('posts');
    userService
      .getProfile(username)
      .then((data) => {
        if (active) setProfile(data);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Profile not found'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [username]);

  const startChat = async () => {
    if (!profile?.user?._id) return;
    setStartingChat(true);
    try {
      const data = await messageService.start(profile.user._id);
      navigate(`/messages/${data.conversation.id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setStartingChat(false);
    }
  };

  const shareProfile = async () => {
    const url = `${window.location.origin}/u/${username}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${profile?.user?.name} on ConnectSphere`, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success('Profile link copied');
      }
    } catch {
      // cancelled
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 px-2 sm:px-0">
        <Skeleton className="h-40 w-full rounded-2xl sm:h-56" />
        <div className="flex items-end gap-4 px-4">
          <Skeleton className="-mt-14 h-28 w-28 rounded-full border-4 border-white dark:border-slate-900" />
          <div className="flex-1 space-y-2 pb-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
        <div className="card space-y-3 p-5">
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-2/3" />
        </div>
        <PostSkeleton />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <EmptyState
        icon={UserRound}
        title="Profile not found"
        description={error || 'This account may have been removed or the username is incorrect.'}
        action={
          <Link to="/explore">
            <Button>Find people</Button>
          </Link>
        }
      />
    );
  }

  const person = profile.user;
  const isMe = profile.isMe || String(person._id) === String(me?._id);

  return (
    <div ref={profileRef} className="space-y-0">
      <div className="card overflow-hidden">
        <div className="relative h-36 bg-gradient-to-br from-brand-500 via-indigo-500 to-accent-500 sm:h-52">
          {person.cover?.url ? (
            <img
              src={assetUrl(person.cover.url)}
              alt={`${person.name}'s cover`}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 bg-grid opacity-20" />
          )}
          <button
            type="button"
            onClick={shareProfile}
            className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-slate-950/50 px-3 py-1.5 text-xs font-medium text-white backdrop-blur transition hover:bg-slate-950/70"
          >
            <Link2 className="h-3.5 w-3.5" /> Share
          </button>
        </div>

        <div className="px-4 pb-4 sm:px-6">
          <div className="flex items-end justify-between gap-3">
            <Avatar
              user={person}
              size="2xl"
              className="-mt-12 border-4 border-white shadow-lg dark:border-slate-900 sm:-mt-16"
            />
            <div className="mb-1 flex flex-wrap items-center gap-2">
              {isMe ? (
                <>
                  <Link to="/edit-profile">
                    <Button variant="outline" size="sm">
                      <Pencil className="h-4 w-4" /> Edit profile
                    </Button>
                  </Link>
                  <Link to="/settings">
                    <Button variant="ghost" size="sm">
                      Settings
                    </Button>
                  </Link>
                </>
              ) : (
                <>
                  <Button variant="secondary" size="sm" loading={startingChat} onClick={startChat}>
                    <MessageSquare className="h-4 w-4" /> Message
                  </Button>
                  <FollowButton
                    user={{ ...person, isFollowing: profile.isFollowing }}
                    onChange={(data) =>
                      setProfile((current) => ({
                        ...current,
                        isFollowing: data.following,
                        user: { ...current.user, followersCount: data.followersCount },
                      }))
                    }
                  />
                </>
              )}
            </div>
          </div>

          <div className="mt-3">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
                {person.name}
              </h1>
              {profile.isFollowedBy && !isMe ? (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-white/10 dark:text-slate-300">
                  Follows you
                </span>
              ) : null}
              {person.role === 'admin' ? (
                <span className="rounded-full bg-brand-500/10 px-2 py-0.5 text-[10px] font-bold uppercase text-brand-600 dark:text-brand-300">
                  Admin
                </span>
              ) : null}
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400">@{person.username}</p>

            {person.bio ? (
              <p className="mt-3 max-w-2xl whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {person.bio}
              </p>
            ) : null}

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
              {person.location ? (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {person.location}
                </span>
              ) : null}
              {person.website ? (
                <a
                  href={person.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-brand-600 hover:underline dark:text-brand-300"
                >
                  <Globe className="h-3.5 w-3.5" /> {person.website.replace(/^https?:\/\//, '')}
                </a>
              ) : null}
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="h-3.5 w-3.5" /> Joined {formatDate(person.createdAt, 'MMMM yyyy')}
              </span>
            </div>

            <div className="mt-4 flex items-center gap-5 text-sm">
              <span className="text-slate-500 dark:text-slate-400">
                <strong className="font-semibold text-slate-900 dark:text-white">
                  {formatCount(person.postsCount)}
                </strong>{' '}
                posts
              </span>
              <button
                type="button"
                onClick={() => setTab('followers')}
                className="text-slate-500 transition hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-300"
              >
                <strong className="font-semibold text-slate-900 dark:text-white">
                  {formatCount(person.followersCount)}
                </strong>{' '}
                followers
              </button>
              <button
                type="button"
                onClick={() => setTab('following')}
                className="text-slate-500 transition hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-300"
              >
                <strong className="font-semibold text-slate-900 dark:text-white">
                  {formatCount(person.followingCount)}
                </strong>{' '}
                following
              </button>
            </div>
          </div>
        </div>

        <div className="flex border-t border-slate-100 dark:border-white/10">
          {[
            { key: 'posts', label: 'Posts' },
            { key: 'followers', label: 'Followers' },
            { key: 'following', label: 'Following' },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`relative flex-1 px-4 py-3 text-sm font-semibold transition ${
                tab === item.key
                  ? 'text-brand-600 dark:text-brand-300'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {item.label}
              {tab === item.key ? (
                <span className="absolute inset-x-6 bottom-0 h-0.5 rounded-full bg-brand-500" />
              ) : null}
            </button>
          ))}
        </div>
      </div>

      <div className="pt-4">
        {tab === 'posts' ? (
          posts.initialLoading ? (
            <PostSkeleton />
          ) : posts.items.length === 0 ? (
            <EmptyState
              icon={Camera}
              title={isMe ? 'Share your first post' : 'No posts yet'}
              description={
                isMe
                  ? 'Your profile is looking a little quiet. Post a thought or a photo to get started.'
                  : `${person.name} has not shared any posts yet.`
              }
              action={
                isMe ? (
                  <Link to="/create">
                    <Button>Create a post</Button>
                  </Link>
                ) : null
              }
            />
          ) : (
            <div className="space-y-4">
              {posts.items.map((post) => (
                <PostCard
                  key={post._id}
                  post={post}
                  onDeleted={(id) =>
                    posts.setItems((current) => current.filter((item) => item._id !== id))
                  }
                />
              ))}
              <div ref={postsSentinel} className="h-1" />
              {posts.loading ? (
                <div className="flex justify-center py-3">
                  <Spinner />
                </div>
              ) : null}
              {posts.hasMore && !posts.loading ? (
                <div className="flex justify-center">
                  <Button variant="ghost" size="sm" onClick={posts.loadMore}>
                    Load more posts
                  </Button>
                </div>
              ) : null}
            </div>
          )
        ) : (
          <FollowList username={username} type={tab} />
        )}
      </div>
    </div>
  );
};

export default Profile;
