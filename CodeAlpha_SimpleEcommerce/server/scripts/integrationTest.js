import dotenv from 'dotenv';
import mongoose from 'mongoose';
import fs from 'fs/promises';
import path from 'path';
import connectDB from '../config/db.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Review from '../models/Review.js';
import User from '../models/User.js';
import Category from '../models/Category.js';

dotenv.config();

const baseUrl = (process.env.SMOKE_BASE_URL || 'http://localhost:5000').replace(/\/$/, '');
const adminEmail = process.env.SMOKE_ADMIN_EMAIL || '';
const adminPassword = process.env.SMOKE_ADMIN_PASSWORD || '';

let checks = 0;
let testUserId = '';
let testProductId = '';
let testCategoryId = '';
let uploadedImageUrl = '';
let reviewedProductId = '';
const orderIds = [];

const assert = (condition, message, detail = '') => {
  checks += 1;
  if (!condition) {
    throw new Error(`${message}${detail ? `: ${detail}` : ''}`);
  }
  console.log(`PASS  ${message}`);
};

const parseData = async (response) => {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
};

const request = async (endpoint, { method = 'GET', body, cookie, formData } = {}) => {
  const headers = { Accept: 'application/json' };
  if (body) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;

  const response = await fetch(`${baseUrl}${endpoint}`, {
    method,
    headers,
    body: formData || (body ? JSON.stringify(body) : undefined),
  });

  return { response, data: await parseData(response) };
};

const getCookie = (response) => {
  const setCookies =
    typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : [response.headers.get('set-cookie')].filter(Boolean);

  return setCookies.map((value) => value.split(';')[0]).join('; ');
};

const expectStatus = (result, status, label) => {
  assert(
    result.response.status === status,
    label,
    result.data?.message || `expected ${status}, received ${result.response.status}`
  );
};

const login = async (email, password, label) => {
  const result = await request('/api/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  expectStatus(result, 200, `${label} login succeeds`);
  const cookie = getCookie(result.response);
  assert(Boolean(cookie), `${label} login returns a session cookie`);
  return { cookie, user: result.data.user, result };
};

const recalculateRating = async (productId) => {
  if (!productId) return;

  const stats = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(productId) } },
    { $group: { _id: '$product', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  await Product.updateOne(
    { _id: productId },
    {
      rating: stats[0] ? Math.round(stats[0].avg * 10) / 10 : 0,
      numReviews: stats[0] ? stats[0].count : 0,
    }
  );
};

const removeUploadedFile = async () => {
  if (!uploadedImageUrl) return;
  const filePath = path.join(process.cwd(), 'uploads', path.basename(uploadedImageUrl));
  try {
    await fs.unlink(filePath);
  } catch {
    // File may already be gone.
  }
};

const cleanup = async () => {
  if (testUserId) {
    for (const orderId of orderIds) {
      const order = await Order.findById(orderId);
      if (order && order.orderStatus !== 'Cancelled') {
        for (const item of order.orderItems) {
          await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: item.quantity } }
          );
        }
      }
      await Order.deleteOne({ _id: orderId });
    }

    await Review.deleteMany({ user: testUserId });
    await recalculateRating(reviewedProductId);
    await User.deleteOne({ _id: testUserId });
  }

  if (reviewedProductId) {
    await recalculateRating(reviewedProductId);
  }

  if (testProductId) {
    await Product.deleteOne({ _id: testProductId });
  }

  if (testCategoryId) {
    await Category.deleteOne({ _id: testCategoryId });
  }

  await removeUploadedFile();
};

const main = async () => {
  if (!adminEmail || !adminPassword) {
    throw new Error(
      'SMOKE_ADMIN_EMAIL and SMOKE_ADMIN_PASSWORD are required for the integration test'
    );
  }

  console.log(`ShopSphere integration test -> ${baseUrl}`);

  const suffix = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const email = `smoke.${suffix}@shopsphere.dev`;
  const initialPassword = 'Smoke@12345';
  const newPassword = 'Smoke@67890';

  await connectDB();

  const productsResult = await request('/api/products?limit=10&sort=newest');
  expectStatus(productsResult, 200, 'Product catalogue loads');
  const product = (productsResult.data.products || []).find((item) => item.stock >= 3);
  assert(Boolean(product), 'A product with available stock was found for testing');
  const initialStock = product.stock;

  const registerResult = await request('/api/auth/register', {
    method: 'POST',
    body: { name: 'Smoke Tester', email, password: initialPassword },
  });
  expectStatus(registerResult, 201, 'New customer registration succeeds');
  let userCookie = getCookie(registerResult.response);
  assert(Boolean(userCookie), 'Registration returns a session cookie');
  testUserId = registerResult.data.user._id;

  let meResult = await request('/api/auth/me', { cookie: userCookie });
  expectStatus(meResult, 200, 'New customer profile loads');
  assert(meResult.data.user.email === email, 'Registered customer session is correct');

  const profileResult = await request('/api/auth/profile', {
    method: 'PUT',
    cookie: userCookie,
    body: {
      name: 'Smoke Tester Updated',
      phone: '9876543210',
      address: {
        street: '12 Test Street',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400001',
        country: 'India',
      },
    },
  });
  expectStatus(profileResult, 200, 'Profile update succeeds');
  assert(
    profileResult.data.user.name === 'Smoke Tester Updated',
    'Profile update persists the new name'
  );

  const addCartResult = await request('/api/cart', {
    method: 'POST',
    cookie: userCookie,
    body: { productId: product._id, quantity: 1 },
  });
  expectStatus(addCartResult, 200, 'Add to cart succeeds');

  const updateCartResult = await request(`/api/cart/${product._id}`, {
    method: 'PUT',
    cookie: userCookie,
    body: { quantity: 2 },
  });
  expectStatus(updateCartResult, 200, 'Cart quantity update succeeds');
  const cartItem = (updateCartResult.data.cart?.items || []).find(
    (item) => String(item.product?._id || item.product) === String(product._id)
  );
  assert(cartItem?.quantity === 2, 'Cart quantity update persists');

  const removeCartResult = await request(`/api/cart/${product._id}`, {
    method: 'DELETE',
    cookie: userCookie,
  });
  expectStatus(removeCartResult, 200, 'Remove from cart succeeds');

  const addWishlistResult = await request('/api/wishlist', {
    method: 'POST',
    cookie: userCookie,
    body: { productId: product._id },
  });
  expectStatus(addWishlistResult, 200, 'Add to wishlist succeeds');

  const wishlistResult = await request('/api/wishlist', { cookie: userCookie });
  expectStatus(wishlistResult, 200, 'Wishlist loads');
  assert(
    (wishlistResult.data.wishlist?.products || []).some(
      (item) => String(item?._id || item) === String(product._id)
    ),
    'Wishlist contains the selected product'
  );

  const removeWishlistResult = await request(`/api/wishlist/${product._id}`, {
    method: 'DELETE',
    cookie: userCookie,
  });
  expectStatus(removeWishlistResult, 200, 'Remove from wishlist succeeds');

  const reviewResult = await request('/api/reviews', {
    method: 'POST',
    cookie: userCookie,
    body: {
      product: product._id,
      rating: 5,
      comment: `Integration review ${suffix}`,
    },
  });
  expectStatus(reviewResult, 201, 'Create product review succeeds');
  reviewedProductId = product._id;
  const reviewId = reviewResult.data.review._id;

  const deleteReviewResult = await request(`/api/reviews/${reviewId}`, {
    method: 'DELETE',
    cookie: userCookie,
  });
  expectStatus(deleteReviewResult, 200, 'Delete own review succeeds');

  const changePasswordResult = await request('/api/auth/password', {
    method: 'PUT',
    cookie: userCookie,
    body: { currentPassword: initialPassword, newPassword },
  });
  expectStatus(changePasswordResult, 200, 'Change password succeeds');

  const relogin = await login(email, newPassword, 'Customer with updated password');
  userCookie = relogin.cookie;

  const orderResult = await request('/api/orders', {
    method: 'POST',
    cookie: userCookie,
    body: {
      orderItems: [{ product: product._id, quantity: 1 }],
      shippingAddress: {
        fullName: 'Smoke Tester Updated',
        phone: '9876543210',
        street: '12 Test Street',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400001',
        country: 'India',
      },
      paymentMethod: 'COD',
      notes: 'Integration test order',
    },
  });
  expectStatus(orderResult, 201, 'Cash on Delivery checkout succeeds');
  const customerOrderId = orderResult.data.order._id;
  orderIds.push(customerOrderId);
  assert(orderResult.data.order.totalPrice > 0, 'Order total is calculated');

  const clearedCart = await request('/api/cart', { cookie: userCookie });
  expectStatus(clearedCart, 200, 'Cart reloads after checkout');
  assert((clearedCart.data.cart?.items || []).length === 0, 'Cart is cleared after checkout');

  const productAfterOrder = await request(`/api/products/${product._id}`);
  expectStatus(productAfterOrder, 200, 'Product loads after checkout');
  assert(
    productAfterOrder.data.product.stock === initialStock - 1,
    'Order checkout decrements stock'
  );

  const cancelOrderResult = await request(`/api/orders/${customerOrderId}/cancel`, {
    method: 'PUT',
    cookie: userCookie,
  });
  expectStatus(cancelOrderResult, 200, 'Customer can cancel a pending order');
  assert(
    cancelOrderResult.data.order.orderStatus === 'Cancelled',
    'Cancelled order status is saved'
  );

  const productAfterCancel = await request(`/api/products/${product._id}`);
  expectStatus(productAfterCancel, 200, 'Product reloads after cancellation');
  assert(
    productAfterCancel.data.product.stock === initialStock,
    'Order cancellation restores stock'
  );

  const adminLogin = await login(adminEmail, adminPassword, 'Admin');

  const categoryResult = await request('/api/categories', {
    method: 'POST',
    cookie: adminLogin.cookie,
    body: {
      name: `Smoke Category ${suffix}`,
      description: 'Temporary category created by the integration test',
      image: '',
    },
  });
  expectStatus(categoryResult, 201, 'Admin creates a category');
  testCategoryId = categoryResult.data.category._id;

  const categoryUpdate = await request(`/api/categories/${testCategoryId}`, {
    method: 'PUT',
    cookie: adminLogin.cookie,
    body: { description: 'Updated by the integration test' },
  });
  expectStatus(categoryUpdate, 200, 'Admin updates the category');
  assert(
    categoryUpdate.data.category.description === 'Updated by the integration test',
    'Category update persists'
  );

  const pngBase64 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=';
  const formData = new FormData();
  formData.append(
    'image',
    new Blob([Buffer.from(pngBase64, 'base64')], { type: 'image/png' }),
    'smoke.png'
  );

  const uploadResult = await request('/api/products/upload', {
    method: 'POST',
    cookie: adminLogin.cookie,
    formData,
  });
  expectStatus(uploadResult, 201, 'Admin uploads a product image');
  uploadedImageUrl = uploadResult.data.url;
  assert(Boolean(uploadedImageUrl), 'Upload returns an image URL');

  const createProductResult = await request('/api/products', {
    method: 'POST',
    cookie: adminLogin.cookie,
    body: {
      name: `Smoke Product ${suffix}`,
      description: 'Temporary product created by the integration test.',
      brand: 'Smoke',
      category: testCategoryId,
      price: 1000,
      discountPrice: 900,
      stock: 6,
      images: [uploadedImageUrl],
      tags: ['smoke', 'test'],
      isFeatured: true,
      isActive: true,
    },
  });
  expectStatus(createProductResult, 201, 'Admin creates a product');
  testProductId = createProductResult.data.product._id;

  const updateProductResult = await request(`/api/products/${testProductId}`, {
    method: 'PUT',
    cookie: adminLogin.cookie,
    body: { price: 1100, discountPrice: 950, stock: 6, isFeatured: false },
  });
  expectStatus(updateProductResult, 200, 'Admin updates the product');
  assert(
    updateProductResult.data.product.price === 1100,
    'Product update persists the new price'
  );

  const adminOrderResult = await request('/api/orders', {
    method: 'POST',
    cookie: userCookie,
    body: {
      orderItems: [{ product: testProductId, quantity: 2 }],
      shippingAddress: {
        fullName: 'Smoke Tester Updated',
        phone: '9876543210',
        street: '12 Test Street',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400001',
        country: 'India',
      },
      paymentMethod: 'COD',
      notes: 'Integration test order for admin status flow',
    },
  });
  expectStatus(adminOrderResult, 201, 'Checkout with the admin-created product succeeds');
  const adminFlowOrderId = adminOrderResult.data.order._id;
  orderIds.push(adminFlowOrderId);

  const confirmResult = await request(`/api/orders/${adminFlowOrderId}/status`, {
    method: 'PUT',
    cookie: adminLogin.cookie,
    body: { status: 'Confirmed' },
  });
  expectStatus(confirmResult, 200, 'Admin confirms the order');
  assert(
    confirmResult.data.order.orderStatus === 'Confirmed',
    'Confirmation status persists'
  );

  const adminCancelResult = await request(`/api/orders/${adminFlowOrderId}/status`, {
    method: 'PUT',
    cookie: adminLogin.cookie,
    body: { status: 'Cancelled' },
  });
  expectStatus(adminCancelResult, 200, 'Admin cancels the order');
  assert(
    adminCancelResult.data.order.orderStatus === 'Cancelled',
    'Admin cancellation status persists'
  );

  const finalProduct = await request(`/api/products/${testProductId}`, {
    cookie: adminLogin.cookie,
  });
  expectStatus(finalProduct, 200, 'Admin-created product reloads');
  assert(finalProduct.data.product.stock === 6, 'Admin cancellation restores stock');

  const deleteProductResult = await request(`/api/products/${testProductId}`, {
    method: 'DELETE',
    cookie: adminLogin.cookie,
  });
  expectStatus(deleteProductResult, 200, 'Admin deletes the test product');
  testProductId = '';

  const deleteCategoryResult = await request(`/api/categories/${testCategoryId}`, {
    method: 'DELETE',
    cookie: adminLogin.cookie,
  });
  expectStatus(deleteCategoryResult, 200, 'Admin deletes the empty test category');
  testCategoryId = '';

  const finalReviewCleanup = await request(`/api/reviews/${reviewId}`, {
    method: 'DELETE',
    cookie: userCookie,
  });
  assert(
    finalReviewCleanup.response.status === 404,
    'Deleted review is no longer available'
  );

  console.log(`\n${checks} integration checks passed.`);
  console.log('Temporary users, orders, reviews, categories and products will be cleaned up.');
};

main()
  .catch((error) => {
    console.error(`\nFAIL  ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await cleanup();
    } catch (error) {
      console.error(`Cleanup warning: ${error.message}`);
    }
    try {
      await mongoose.disconnect();
    } catch {
      // Ignore disconnect errors.
    }
  });
