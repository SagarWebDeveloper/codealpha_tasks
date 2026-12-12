import { useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { useNavigate } from 'react-router-dom';
import { uploadApi } from '../api';
import { getErrorMessage } from '../api/client';
import Avatar from '../components/Avatar';
import { Spinner } from '../components/Loader';
import { formatDate } from '../utils/format';
import { LogOut, Moon, Sun, Upload } from '../components/Icons';

export default function Profile() {
  const { user, updateProfile, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleSave = async (event) => {
    event.preventDefault();
    if (!name.trim()) {
      toast.error('Name cannot be empty');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({ name: name.trim() });
      toast.success('Profile updated');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not update profile'));
    } finally {
      setSaving(false);
    }
  };

  const handleAvatar = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { data } = await uploadApi.upload(file);
      await updateProfile({ avatarUrl: data.data.url });
      toast.success('Avatar updated');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not upload avatar'));
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Profile</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage your personal information and preferences.
        </p>
      </div>

      <div className="card p-5">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
          <div className="relative">
            <Avatar user={user} size="xl" />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg transition hover:bg-indigo-700 disabled:opacity-60"
              aria-label="Change avatar"
              title="Change avatar"
            >
              {uploading ? <Spinner className="h-4 w-4 text-white" /> : <Upload className="h-4 w-4" />}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={handleAvatar}
            />
          </div>

          <div className="flex-1 text-center sm:text-left">
            <p className="text-lg font-semibold text-slate-900 dark:text-white">{user?.name}</p>
            <p className="text-sm text-slate-400">@{user?.username}</p>
            <p className="mt-1 text-xs text-slate-400">
              Member since {formatDate(user?.createdAt)}
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-4">
          <div>
            <label className="label" htmlFor="profile-name">
              Full name
            </label>
            <input
              id="profile-name"
              className="input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={60}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Username</label>
              <input className="input opacity-70" value={user?.username || ''} disabled />
            </div>
            <div>
              <label className="label">Email</label>
              <input className="input opacity-70" value={user?.email || ''} disabled />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving && <Spinner className="h-4 w-4 text-white" />}
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>

      <div className="card p-5">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Preferences</h2>
        <div className="mt-4 flex items-center justify-between rounded-lg border border-slate-200 p-3 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            {theme === 'dark' ? (
              <Moon className="h-5 w-5 text-indigo-400" />
            ) : (
              <Sun className="h-5 w-5 text-amber-500" />
            )}
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-100">Appearance</p>
              <p className="text-xs text-slate-400">
                Currently using {theme === 'dark' ? 'dark' : 'light'} mode
              </p>
            </div>
          </div>
          <button type="button" onClick={toggleTheme} className="btn-secondary">
            Switch to {theme === 'dark' ? 'light' : 'dark'}
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-lg border border-rose-200 p-3 dark:border-rose-500/30">
          <div className="flex items-center gap-2.5">
            <LogOut className="h-5 w-5 text-rose-500" />
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-100">Log out</p>
              <p className="text-xs text-slate-400">End your session on this device</p>
            </div>
          </div>
          <button type="button" onClick={handleLogout} className="btn-danger">
            Log out
          </button>
        </div>
      </div>
    </div>
  );
}
