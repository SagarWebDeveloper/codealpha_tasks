import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Hash, Image as ImageIcon, Sparkles, AtSign } from 'lucide-react';
import PostComposer from '../components/PostComposer.jsx';

const TIPS = [
  { icon: Hash, title: 'Use hashtags', text: 'Add #topics so people can discover your post on Explore.' },
  { icon: AtSign, title: 'Mention people', text: 'Type @username to mention someone — they get notified instantly.' },
  { icon: ImageIcon, title: 'Add visuals', text: 'Attach up to four images (max 8MB each) to make your post stand out.' },
];

const CreatePost = () => {
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-2 sm:px-0">
      <div>
        <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
          Create a post
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Share a thought, a moment or a photo with your sphere.
        </p>
      </div>

      <PostComposer
        autoFocus
        placeholder="What do you want to share today?"
        onCreated={(post) => {
          toast.success('Your post is live');
          navigate(`/posts/${post._id}`);
        }}
      />

      <div className="card p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <Sparkles className="h-4 w-4 text-brand-500" /> Make it discoverable
        </h2>
        <div className="mt-4 space-y-4">
          {TIPS.map((tip) => (
            <div key={tip.title} className="flex gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-300">
                <tip.icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{tip.title}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{tip.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CreatePost;
