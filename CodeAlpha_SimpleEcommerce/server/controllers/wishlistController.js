import Wishlist from '../models/Wishlist.js';
import Product from '../models/Product.js';
import ApiError from '../utils/apiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const findOrCreateWishlist = async (userId) => {
  let wishlist = await Wishlist.findOne({ user: userId });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: userId, products: [] });
  }
  return wishlist;
};

export const getWishlist = asyncHandler(async (req, res) => {
  const wishlist = await findOrCreateWishlist(req.user._id);
  await wishlist.populate({
    path: 'products',
    select: 'name slug price discountPrice images stock rating numReviews isActive',
  });

  res.json({ success: true, wishlist });
});

export const addToWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.body;

  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const wishlist = await findOrCreateWishlist(req.user._id);

  const alreadyAdded = wishlist.products.some((id) => id.toString() === productId);
  if (!alreadyAdded) {
    wishlist.products.push(product._id);
    await wishlist.save();
  }

  await wishlist.populate({
    path: 'products',
    select: 'name slug price discountPrice images stock rating numReviews isActive',
  });

  res.json({
    success: true,
    message: alreadyAdded ? 'Product is already in your wishlist' : 'Added to wishlist',
    wishlist,
  });
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  const wishlist = await findOrCreateWishlist(req.user._id);
  wishlist.products = wishlist.products.filter((id) => id.toString() !== productId);
  await wishlist.save();

  await wishlist.populate({
    path: 'products',
    select: 'name slug price discountPrice images stock rating numReviews isActive',
  });

  res.json({ success: true, message: 'Removed from wishlist', wishlist });
});
