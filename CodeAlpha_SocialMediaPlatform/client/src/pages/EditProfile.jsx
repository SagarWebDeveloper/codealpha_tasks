import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, Camera, ImagePlus, MailCheck, MapPin, Globe, User, Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { userService } from '../services/userService.js';
import { authService } from '../services/authService.js';
import { getErrorMessage, assetUrl } from '../services/api.js';
import Avatar from '../components/Avatar.jsx';
import { Button, Input, Textarea } from '../components/ui.jsx';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
const MAX_SIZE = 8 * 1024 * 1024;

const EditProfile = () => {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const avatarInput = useRef(null);
  const coverInput = useRef(null);

  const [form, setForm] = useState({
    name: user?.name || '',
    bio: user?.bio || '',
    location: user?.location || '',
    website: user?.website || '',
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [coverPreview, setCoverPreview] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(
    () => () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
      if (coverPreview) URL.revokeObjectURL(coverPreview);
    },
    [avatarPreview, coverPreview],
  );

  const pickFile = (event, target) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!ALLOWED.includes(file.type)) {
      toast.error('Please choose a JPEG, PNG, WEBP, GIF or AVIF image');
      return;
    }
    if (file.size > MAX_SIZE) {
      toast.error('Image must be smaller than 8MB');
      return;
    }

    if (target === 'avatar') {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    } else {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
  };

  const update = (field) => (event) =>
    setForm((current) => ({ ...current, [field]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (form.name.trim().length < 2) return setError('Name must be at least 2 characters');
    if (form.bio.length > 160) return setError('Bio must be at most 160 characters');
    if (form.website && !/^https?:\/\/.+\..+/i.test(form.website.trim())) {
      return setError('Website must be a valid URL starting with http:// or https://');
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('name', form.name.trim());
      formData.append('bio', form.bio.trim());
      formData.append('location', form.location.trim());
      formData.append('website', form.website.trim());
      if (avatarFile) formData.append('avatar', avatarFile);
      if (coverFile) formData.append('cover', coverFile);

      const data = await userService.updateProfile(formData);
      setUser(data.user);
      toast.success('Profile updated');
      navigate(`/u/${data.user.username}`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const resendVerification = async () => {
    setResending(true);
    try {
      const data = await authService.resendVerification();
      toast.success(data.devVerificationUrl ? 'Verification link logged on server console' : 'Verification email sent');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  const coverSrc = coverPreview || (user?.cover?.url ? assetUrl(user.cover.url) : '');
  const avatarUser = {
    ...user,
    avatar: avatarPreview ? { url: avatarPreview } : user?.avatar,
    name: form.name || user?.name,
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4 px-2 sm:px-0">
      <div>
        <Link
          to={`/u/${user?.username}`}
          className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-brand-600 dark:text-slate-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to profile
        </Link>
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
          Edit profile
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Make your profile uniquely yours.
        </p>
      </div>

      {!user?.emailVerified ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-2">
            <MailCheck className="h-4 w-4" /> Your email is not verified yet.
          </p>
          <Button size="sm" variant="outline" loading={resending} onClick={resendVerification}>
            Resend verification
          </Button>
        </div>
      ) : null}

      <form onSubmit={submit} className="card overflow-hidden">
        <div className="relative h-40 bg-gradient-to-br from-brand-500 via-indigo-500 to-accent-500 sm:h-52">
          {coverSrc ? (
            <img src={coverSrc} alt="Cover preview" className="h-full w-full object-cover" />
          ) : (
            <div className="absolute inset-0 bg-grid opacity-20" />
          )}
          <button
            type="button"
            onClick={() => coverInput.current?.click()}
            className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-slate-950/50 px-3 py-1.5 text-xs font-medium text-white backdrop-blur transition hover:bg-slate-950/70"
          >
            <ImagePlus className="h-3.5 w-3.5" /> Change cover
          </button>
          <input
            ref={coverInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => pickFile(event, 'cover')}
          />
        </div>

        <div className="px-4 pb-5 sm:px-6">
          <div className="flex items-end gap-3">
            <div className="relative -mt-12 sm:-mt-14">
              <Avatar
                user={avatarUser}
                size="2xl"
                className="border-4 border-white shadow-lg dark:border-slate-900"
              />
              <button
                type="button"
                onClick={() => avatarInput.current?.click()}
                aria-label="Change profile photo"
                className="absolute bottom-1 right-1 grid h-8 w-8 place-items-center rounded-full bg-brand-500 text-white shadow-lg transition hover:brightness-110"
              >
                <Camera className="h-4 w-4" />
              </button>
              <input
                ref={avatarInput}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => pickFile(event, 'avatar')}
              />
            </div>
            <div className="pb-2">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">@{user?.username}</p>
              <p className="text-[11px] text-slate-400">Username cannot be changed</p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {error ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
                {error}
              </div>
            ) : null}

            <Input
              label="Full name"
              value={form.name}
              onChange={update('name')}
              icon={User}
              maxLength={60}
              required
            />

            <Textarea
              label="Bio"
              value={form.bio}
              onChange={update('bio')}
              maxLength={160}
              placeholder="Tell people a little about yourself"
              hint={`${160 - form.bio.length} characters remaining`}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Location"
                value={form.location}
                onChange={update('location')}
                icon={MapPin}
                maxLength={80}
                placeholder="City, Country"
              />
              <Input
                label="Website"
                value={form.website}
                onChange={update('website')}
                icon={Globe}
                maxLength={200}
                placeholder="https://your-site.com"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-4 py-4 dark:border-white/10 sm:px-6">
          <Link to={`/u/${user?.username}`}>
            <Button type="button" variant="ghost">
              Cancel
            </Button>
          </Link>
          <Button type="submit" loading={saving}>
            <Save className="h-4 w-4" /> Save changes
          </Button>
        </div>
      </form>
    </div>
  );
};

export default EditProfile;
