import mongoose from 'mongoose';
import slugify from '../utils/slugify.js';

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [200, 'Product name cannot exceed 200 characters'],
    },
    slug: {
      type: String,
      unique: true,
      index: true,
      lowercase: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
    },
    brand: { type: String, trim: true, default: '' },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Product category is required'],
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [0, 'Price cannot be negative'],
    },
    discountPrice: {
      type: Number,
      default: 0,
      min: [0, 'Discount price cannot be negative'],
      validate: {
        validator: function (value) {
          return !value || value <= this.price;
        },
        message: 'Discount price cannot be greater than the regular price',
      },
    },
    images: [{ type: String }],
    stock: {
      type: Number,
      required: [true, 'Product stock is required'],
      min: [0, 'Stock cannot be negative'],
      default: 0,
    },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    numReviews: { type: Number, default: 0, min: 0 },
    isFeatured: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    tags: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

productSchema.index({ createdAt: -1 });
productSchema.index({ price: 1 });
productSchema.index({ category: 1 });

productSchema.pre('validate', async function () {
  if (this.isModified('name') || !this.slug) {
    const base = slugify(this.name) || `product-${Date.now()}`;
    let slug = base;
    let count = 1;
    while (await this.constructor.exists({ slug, _id: { $ne: this._id } })) {
      count += 1;
      slug = `${base}-${count}`;
    }
    this.slug = slug;
  }
});

const Product = mongoose.model('Product', productSchema);

export default Product;
