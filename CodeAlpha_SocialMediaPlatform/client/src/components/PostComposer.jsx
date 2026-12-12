import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { ImagePlus, Sparkles, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { postService } from '../services/postService.js';
import { getErrorMessage } from '../services/api.js';
import Avatar from './Avatar.jsx';
import { Button } from './ui.jsx';
import { cn } from '../utils/format.js';

const MAX_LENGTH = 2200;
const MAX_IMAGES = 4;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];

export const PostComposer = ({ onCreated, placeholder, compact = false, autoFocus = false }) => {
  const { user } = useAuth();
  const fileRef = useRef(null);
  const imagesRef = useRef([]);
  const [content, setContent] = useState('');
  const [images, setImages] = useState([]);
  const [posting, setPosting] = useState(false);
  const [focused, setFocused] = useState(autoFocus);

  imagesRef.current = images;

  useEffect(
    () => () => {
      imagesRef.current.forEach((image) => URL.revokeObjectURL(image.preview));
    },
    [],
  );

  const addFiles = (fileList) => {
    const incoming = Array.from(fileList || []);
    const next = [...images];

    for (const file of incoming) {
      if (next.length >= MAX_IMAGES) {
        toast.error(`You can attach up to ${MAX_IMAGES} images`);
        break;
      }
      if (!ALLOWED.includes(file.type)) {
        toast.error('Only JPEG, PNG, WEBP, GIF or AVIF images are allowed');
        continue;
      }
      if (file.size > 8 * 1024 * 1024) {
        toast.error('Each image must be smaller than 8MB');
        continue;
      }
      next.push({ file, preview: URL.createObjectURL(file) });
    }
    setImages(next);
  };

  const removeImage = (index) => {
    setImages((current) => {
      const copy = [...current];
      const [removed] = copy.splice(index, 1);
      if (removed) URL.revokeObjectURL(removed.preview);
      return copy;
    });
  };

  const reset = () => {
    images.forEach((image) => URL.revokeObjectURL(image.preview));
    setContent('');
    setImages([]);
    if (fileRef.current) fileRef.current.value = '';
  };

  const submit = async (event) => {
    event?.preventDefault();
    const text = content.trim();
    if (!text && !images.length) {
      toast.error('Add some text or an image to share');
      return;
    }

    setPosting(true);
    try {
      const formData = new FormData();
      if (text) formData.append('content', text);
      images.forEach((image) => formData.append('images', image.file));

      const data = await postService.create(formData);
      toast.success('Posted to your sphere!');
      reset();
      setFocused(false);
      onCreated?.(data.post);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setPosting(false);
    }
  };

  const remaining = MAX_LENGTH - content.length;
  const canPost = (content.trim() || images.length) && !posting;

  return (
    <form
      onSubmit={submit}
      className={cn(
        'card overflow-hidden transition',
        focused && 'shadow-soft ring-1 ring-brand-500/20',
      )}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        if (event.dataTransfer.files?.length) addFiles(event.dataTransfer.files);
      }}
    >
      <div className="flex gap-3 p-4 sm:p-5">
        <Avatar user={user} size="md" link />
        <div className="min-w-0 flex-1">
          <textarea
            value={content}
            autoFocus={autoFocus}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(event) => setContent(event.target.value.slice(0, MAX_LENGTH))}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') submit(event);
            }}
            rows={compact ? 2 : 3}
            placeholder={placeholder || `What's happening in your sphere, ${user?.name?.split(' ')[0] || 'friend'}?`}
            className="w-full resize-none border-0 bg-transparent p-0 text-[15px] leading-relaxed text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-0 dark:text-slate-100 dark:placeholder:text-slate-500"
            aria-label="Write a post"
          />

          {images.length ? (
            <div
              className={cn(
                'mt-3 grid gap-2',
                images.length === 1 ? 'grid-cols-1' : 'grid-cols-2',
              )}
            >
              {images.map((image, index) => (
                <div key={image.preview} className="group relative overflow-hidden rounded-xl">
                  <img
                    src={image.preview}
                    alt={`Attachment ${index + 1}`}
                    className="h-40 w-full object-cover sm:h-48"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    aria-label="Remove image"
                    className="absolute right-2 top-2 rounded-full bg-slate-950/70 p-1.5 text-white backdrop-blur transition hover:bg-rose-500"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : null}

          <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-white/10">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-sm font-medium text-brand-600 transition hover:bg-brand-500/10 dark:text-brand-300"
              >
                <ImagePlus className="h-5 w-5" />
                <span className="hidden sm:inline">Photo</span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(event) => addFiles(event.target.files)}
              />
              <span className="hidden text-[11px] text-slate-400 sm:block">
                #hashtags and @mentions supported
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <span
                className={cn(
                  'text-[11px] font-medium tabular-nums',
                  remaining < 0
                    ? 'text-rose-500'
                    : remaining < 160
                      ? 'text-amber-500'
                      : 'text-slate-400',
                )}
              >
                {remaining}
              </span>
              <Button type="submit" size="sm" loading={posting} disabled={!canPost}>
                <Sparkles className="h-4 w-4" />
                Post
              </Button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
};

export default PostComposer;
