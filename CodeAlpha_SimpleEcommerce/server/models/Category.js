import mongoose from 'mongoose';
import slugify from '../utils/slugify.js';

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      unique: true,
      maxlength: [60, 'Category name cannot exceed 60 characters'],
    },
    slug: {
      type: String,
      unique: true,
      index: true,
      lowercase: true,
    },
    description: { type: String, trim: true, default: '' },
    image: { type: String, default: '' },
  },
  { timestamps: true }
);

categorySchema.pre('validate', async function () {
  if (this.isModified('name') || !this.slug) {
    const base = slugify(this.name) || `category-${Date.now()}`;
    let slug = base;
    let count = 1;
    while (await this.constructor.exists({ slug, _id: { $ne: this._id } })) {
      count += 1;
      slug = `${base}-${count}`;
    }
    this.slug = slug;
  }
});

const Category = mongoose.model('Category', categorySchema);

export default Category;
