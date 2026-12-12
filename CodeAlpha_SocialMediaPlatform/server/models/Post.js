import mongoose from 'mongoose';

const mediaSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    type: { type: String, enum: ['image', 'video'], default: 'image' },
  },
  { _id: false },
);

const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    content: {
      type: String,
      trim: true,
      maxlength: [2200, 'Post content must be at most 2200 characters'],
      default: '',
    },
    media: { type: [mediaSchema], default: [] },
    tags: { type: [String], default: [], index: true },
    mentions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    likeCount: { type: Number, default: 0, min: 0 },
    commentCount: { type: Number, default: 0, min: 0 },
    bookmarkCount: { type: Number, default: 0, min: 0 },
    isEdited: { type: Boolean, default: false },
    isHidden: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  },
);

postSchema.virtual('id').get(function id() {
  return this._id.toString();
});

postSchema.index({ createdAt: -1 });
postSchema.index({ content: 'text', tags: 'text' });

const Post = mongoose.model('Post', postSchema);

export default Post;
