import Review from '../models/Review.js';
import Product from '../models/Product.js';
import ApiError from '../utils/apiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const recalculateProductRating = async (productId) => {
  const stats = await Review.aggregate([
    { $match: { product: productId } },
    { $group: { _id: '$product', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  const product = await Product.findById(productId);
  if (!product) return;

  product.rating = stats[0] ? Math.round(stats[0].avg * 10) / 10 : 0;
  product.numReviews = stats[0] ? stats[0].count : 0;
  await product.save();
};

export const createReview = asyncHandler(async (req, res) => {
  const { product, rating, comment } = req.body;

  const existingProduct = await Product.findOne({ _id: product, isActive: true });
  if (!existingProduct) {
    throw new ApiError(404, 'Product not found');
  }

  const alreadyReviewed = await Review.findOne({ product, user: req.user._id });
  if (alreadyReviewed) {
    throw new ApiError(400, 'You have already reviewed this product');
  }

  const review = await Review.create({
    product,
    user: req.user._id,
    rating,
    comment,
  });

  await recalculateProductRating(existingProduct._id);

  const populated = await review.populate('user', 'name');

  res.status(201).json({ success: true, message: 'Review added successfully', review: populated });
});

export const getProductReviews = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const product = await Product.findById(id);
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const reviews = await Review.find({ product: id })
    .populate('user', 'name')
    .sort({ createdAt: -1 });

  res.json({ success: true, reviews });
});

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new ApiError(404, 'Review not found');
  }

  const isOwner = review.user.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not allowed to delete this review');
  }

  const productId = review.product;
  await review.deleteOne();
  await recalculateProductRating(productId);

  res.json({ success: true, message: 'Review deleted successfully' });
});
