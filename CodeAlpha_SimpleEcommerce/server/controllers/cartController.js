import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import ApiError from '../utils/apiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getEffectivePrice } from '../utils/price.js';

const FREE_SHIPPING_THRESHOLD = 999;
const SHIPPING_FEE = 79;

const findOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  return cart;
};

const populateCart = (cart) =>
  cart.populate({
    path: 'items.product',
    select: 'name slug price discountPrice images stock isActive',
  });

const shapeCart = (cart) => {
  const items = (cart.items || [])
    .filter((item) => item.product)
    .map((item) => {
      const unitPrice = getEffectivePrice(item.product);
      return {
        product: item.product,
        quantity: item.quantity,
        unitPrice,
        lineTotal: unitPrice * item.quantity,
      };
    });

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const total = subtotal + shipping;

  return {
    items,
    subtotal,
    shipping,
    total,
    itemCount,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
  };
};

export const getCart = asyncHandler(async (req, res) => {
  const cart = await findOrCreateCart(req.user._id);
  await populateCart(cart);
  res.json({ success: true, cart: shapeCart(cart) });
});

export const addToCart = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  const quantity = Math.max(1, parseInt(req.body.quantity, 10) || 1);

  const product = await Product.findOne({ _id: productId, isActive: true });
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  if (product.stock < 1) {
    throw new ApiError(400, 'This product is out of stock');
  }

  const cart = await findOrCreateCart(req.user._id);
  const existing = cart.items.find((item) => item.product.toString() === productId);

  if (existing) {
    const newQuantity = existing.quantity + quantity;
    if (newQuantity > product.stock) {
      throw new ApiError(400, `Only ${product.stock} unit(s) available in stock`);
    }
    existing.quantity = newQuantity;
  } else {
    if (quantity > product.stock) {
      throw new ApiError(400, `Only ${product.stock} unit(s) available in stock`);
    }
    cart.items.push({ product: product._id, quantity });
  }

  await cart.save();
  await populateCart(cart);

  res.json({ success: true, message: 'Added to cart', cart: shapeCart(cart) });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const quantity = parseInt(req.body.quantity, 10);

  const cart = await findOrCreateCart(req.user._id);
  const item = cart.items.find((entry) => entry.product.toString() === productId);

  if (!item) {
    throw new ApiError(404, 'This item is not in your cart');
  }

  if (Number.isNaN(quantity) || quantity < 1) {
    cart.items = cart.items.filter((entry) => entry.product.toString() !== productId);
  } else {
    const product = await Product.findById(productId);
    if (!product) {
      throw new ApiError(404, 'Product not found');
    }
    if (quantity > product.stock) {
      throw new ApiError(400, `Only ${product.stock} unit(s) available in stock`);
    }
    item.quantity = quantity;
  }

  await cart.save();
  await populateCart(cart);

  res.json({ success: true, cart: shapeCart(cart) });
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  const cart = await findOrCreateCart(req.user._id);
  cart.items = cart.items.filter((entry) => entry.product.toString() !== productId);
  await cart.save();
  await populateCart(cart);

  res.json({ success: true, message: 'Item removed from cart', cart: shapeCart(cart) });
});

export const clearCart = asyncHandler(async (req, res) => {
  const cart = await findOrCreateCart(req.user._id);
  cart.items = [];
  await cart.save();

  res.json({ success: true, message: 'Cart cleared', cart: shapeCart(cart) });
});
