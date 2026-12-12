import Order, { ORDER_STATUSES } from '../models/Order.js';
import Product from '../models/Product.js';
import Cart from '../models/Cart.js';
import ApiError from '../utils/apiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getEffectivePrice } from '../utils/price.js';

const FREE_SHIPPING_THRESHOLD = 999;
const SHIPPING_FEE = 79;

export const createOrder = asyncHandler(async (req, res) => {
  const { orderItems, shippingAddress, paymentMethod = 'COD', notes = '' } = req.body;

  if (!Array.isArray(orderItems) || orderItems.length === 0) {
    throw new ApiError(400, 'Your order must contain at least one item');
  }

  if (paymentMethod === 'RAZORPAY') {
    throw new ApiError(
      400,
      'Online payment is not available yet. Please choose Cash on Delivery.'
    );
  }

  if (paymentMethod !== 'COD') {
    throw new ApiError(400, 'Invalid payment method');
  }

  const builtItems = [];
  let itemsPrice = 0;

  for (const raw of orderItems) {
    const quantity = parseInt(raw.quantity, 10);
    if (!raw.product || Number.isNaN(quantity) || quantity < 1) {
      throw new ApiError(400, 'One of the order items is invalid');
    }

    const product = await Product.findOne({ _id: raw.product, isActive: true });
    if (!product) {
      throw new ApiError(404, 'One of the products in your order is no longer available');
    }

    if (product.stock < quantity) {
      throw new ApiError(400, `Only ${product.stock} unit(s) of ${product.name} available`);
    }

    const unitPrice = getEffectivePrice(product);
    itemsPrice += unitPrice * quantity;

    builtItems.push({
      product: product._id,
      name: product.name,
      image: product.images && product.images.length > 0 ? product.images[0] : '',
      price: unitPrice,
      quantity,
    });
  }

  const shippingPrice = itemsPrice === 0 || itemsPrice >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  const taxPrice = 0;
  const totalPrice = itemsPrice + shippingPrice + taxPrice;

  const decremented = [];

  try {
    for (const item of builtItems) {
      const result = await Product.updateOne(
        { _id: item.product, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } }
      );

      if (result.modifiedCount === 0) {
        throw new ApiError(400, `Insufficient stock for ${item.name}`);
      }

      decremented.push(item);
    }

    const order = await Order.create({
      user: req.user._id,
      orderItems: builtItems,
      shippingAddress,
      itemsPrice,
      shippingPrice,
      taxPrice,
      totalPrice,
      paymentMethod,
      paymentStatus: 'Pending',
      orderStatus: 'Pending',
      isPaid: false,
      notes,
    });

    await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });

    res.status(201).json({ success: true, message: 'Order placed successfully', order });
  } catch (error) {
    for (const item of decremented) {
      await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } });
    }
    throw error;
  }
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, orders });
});

export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email');

  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  const isOwner = order.user && order.user._id.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not allowed to view this order');
  }

  res.json({ success: true, order });
});

export const getAllOrders = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;

  const filter = {};
  if (status && ORDER_STATUSES.includes(status)) {
    filter.orderStatus = status;
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Order.countDocuments(filter),
  ]);

  res.json({
    success: true,
    orders,
    page: pageNum,
    pages: Math.ceil(total / limitNum),
    total,
  });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  if (!ORDER_STATUSES.includes(status)) {
    throw new ApiError(400, 'Invalid order status');
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.orderStatus === status) {
    return res.json({ success: true, message: 'Order already has this status', order });
  }

  if (['Delivered', 'Cancelled'].includes(order.orderStatus)) {
    throw new ApiError(400, `This order is already ${order.orderStatus.toLowerCase()} and cannot be changed`);
  }

  if (status === 'Cancelled' && !['Pending', 'Confirmed', 'Processing'].includes(order.orderStatus)) {
    throw new ApiError(400, 'This order can no longer be cancelled');
  }

  if (status === 'Cancelled') {
    for (const item of order.orderItems) {
      await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } });
    }
    if (order.isPaid) order.paymentStatus = 'Refunded';
  }

  order.orderStatus = status;

  if (status === 'Delivered') {
    order.deliveredAt = new Date();
    order.isPaid = true;
    order.paidAt = order.paidAt || new Date();
    order.paymentStatus = 'Paid';
  }

  await order.save();

  res.json({ success: true, message: 'Order status updated successfully', order });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    throw new ApiError(404, 'Order not found');
  }

  if (order.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You are not allowed to cancel this order');
  }

  if (!['Pending', 'Confirmed'].includes(order.orderStatus)) {
    throw new ApiError(400, 'This order can no longer be cancelled');
  }

  for (const item of order.orderItems) {
    await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } });
  }

  order.orderStatus = 'Cancelled';
  if (order.isPaid) order.paymentStatus = 'Refunded';

  await order.save();

  res.json({ success: true, message: 'Order cancelled successfully', order });
});
