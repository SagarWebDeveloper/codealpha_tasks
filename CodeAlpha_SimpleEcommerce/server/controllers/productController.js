import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import Cart from '../models/Cart.js';
import Wishlist from '../models/Wishlist.js';
import Review from '../models/Review.js';
import ApiError from '../utils/apiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import escapeRegex from '../utils/escapeRegex.js';

export const getProducts = asyncHandler(async (req, res) => {
  const { keyword, category, minPrice, maxPrice, sort, featured, page = 1, limit = 12 } = req.query;

  const showInactive = req.query.includeInactive === 'true' && req.user?.role === 'admin';
  const filter = showInactive ? {} : { isActive: true };

  if (keyword && keyword.trim()) {
    const rx = new RegExp(escapeRegex(keyword.trim()), 'i');
    filter.$or = [{ name: rx }, { brand: rx }, { tags: rx }];
  }

  if (category) {
    if (mongoose.isValidObjectId(category)) {
      filter.category = category;
    } else {
      const cat = await Category.findOne({ slug: category });
      filter.category = cat ? cat._id : null;
    }
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined && minPrice !== '') filter.price.$gte = Number(minPrice);
    if (maxPrice !== undefined && maxPrice !== '') filter.price.$lte = Number(maxPrice);
    if (Object.keys(filter.price).length === 0) delete filter.price;
  }

  if (featured === 'true') filter.isFeatured = true;

  let sortObj = { createdAt: -1 };
  if (sort === 'price-asc') sortObj = { price: 1 };
  else if (sort === 'price-desc') sortObj = { price: -1 };
  else if (sort === 'rating') sortObj = { rating: -1 };
  else if (sort === 'popular') sortObj = { numReviews: -1 };
  else if (sort === 'oldest') sortObj = { createdAt: 1 };

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(60, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort(sortObj)
      .skip(skip)
      .limit(limitNum),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    products,
    page: pageNum,
    pages: Math.ceil(total / limitNum),
    total,
    limit: limitNum,
  });
});

export const getProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = mongoose.isValidObjectId(id) ? { _id: id } : { slug: id };
  const showInactive = req.query.includeInactive === 'true' && req.user?.role === 'admin';

  const product = await Product.findOne(showInactive ? query : { ...query, isActive: true }).populate(
    'category',
    'name slug'
  );

  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  res.json({ success: true, product });
});

export const getRelatedProducts = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const products = await Product.find({
    _id: { $ne: product._id },
    category: product.category,
    isActive: true,
  })
    .populate('category', 'name slug')
    .limit(4);

  res.json({ success: true, products });
});

export const getFeaturedProducts = asyncHandler(async (req, res) => {
  const products = await Product.find({ isFeatured: true, isActive: true })
    .populate('category', 'name slug')
    .sort({ createdAt: -1 })
    .limit(8);

  res.json({ success: true, products });
});

export const createProduct = asyncHandler(async (req, res) => {
  const { name, description, brand, category, price, discountPrice, images, stock, isFeatured, tags, isActive } =
    req.body;

  const cat = await Category.findById(category);
  if (!cat) {
    throw new ApiError(400, 'Selected category does not exist');
  }

  const product = await Product.create({
    name,
    description,
    brand,
    category,
    price,
    discountPrice,
    images: images || [],
    stock,
    isFeatured: Boolean(isFeatured),
    tags: tags || [],
    isActive: isActive !== false,
  });

  res.status(201).json({ success: true, message: 'Product created successfully', product });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  if (req.body.category) {
    const cat = await Category.findById(req.body.category);
    if (!cat) {
      throw new ApiError(400, 'Selected category does not exist');
    }
  }

  const editable = [
    'name',
    'description',
    'brand',
    'category',
    'price',
    'discountPrice',
    'images',
    'stock',
    'isFeatured',
    'tags',
    'isActive',
  ];

  editable.forEach((field) => {
    if (req.body[field] !== undefined) product[field] = req.body[field];
  });

  await product.save();

  res.json({ success: true, message: 'Product updated successfully', product });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  await Promise.all([
    Product.deleteOne({ _id: product._id }),
    Cart.updateMany({}, { $pull: { items: { product: product._id } } }),
    Wishlist.updateMany({}, { $pull: { products: product._id } }),
    Review.deleteMany({ product: product._id }),
  ]);

  res.json({ success: true, message: 'Product deleted successfully' });
});

export const uploadProductImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please upload an image file');
  }

  const url = `/uploads/${req.file.filename}`;
  res.status(201).json({ success: true, message: 'Image uploaded successfully', url });
});
