import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { UserMinus, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { userService } from '../services/userService.js';
import { getErrorMessage } from '../services/api.js';
import { Button } from './ui.jsx';

export const FollowButton = ({ user, onChange, size = 'sm', className = '' }) => {
  const { user: me } = useAuth();
  const [following, setFollowing] = useState(Boolean(user?.isFollowing));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setFollowing(Boolean(user?.isFollowing));
  }, [user?.isFollowing, user?._id]);

  if (!user?._id) return null;
  if (String(user._id) === String(me?._id) || user.isMe) return null;

  const toggle = async () => {
    setLoading(true);
    const next = !following;
    setFollowing(next);
    try {
      const data = next
        ? await userService.follow(user._id)
        : await userService.unfollow(user._id);
      setFollowing(Boolean(data.following));
      onChange?.(data);
      toast.success(next ? `Following ${user.name}` : `Unfollowed ${user.name}`);
    } catch (error) {
      setFollowing(!next);
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      size={size}
      variant={following ? 'secondary' : 'primary'}
      loading={loading}
      onClick={toggle}
      className={className}
    >
      {following ? <UserMinus className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
      {following ? 'Following' : 'Follow'}
    </Button>
  );
};

export default FollowButton;
