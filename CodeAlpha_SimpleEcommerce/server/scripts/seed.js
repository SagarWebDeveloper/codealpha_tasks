import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import Review from '../models/Review.js';
import User from '../models/User.js';

dotenv.config();

const image = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=80`;

const categories = [
  {
    key: 'electronics',
    name: 'Electronics',
    description: 'Everyday tech that looks good, works hard, and feels premium.',
    image: image('photo-1498049794561-7780e7231661'),
  },
  {
    key: 'fashion',
    name: 'Fashion',
    description: 'Modern wardrobe staples designed for comfort and easy styling.',
    image: image('photo-1445205170230-053b83016050'),
  },
  {
    key: 'home-living',
    name: 'Home & Living',
    description: 'Thoughtful pieces that make your space calmer and more personal.',
    image: image('photo-1616486338812-3dadae4b4ace'),
  },
  {
    key: 'beauty-care',
    name: 'Beauty & Care',
    description: 'Simple, effective personal care for an everyday glow.',
    image: image('photo-1596462502278-27bfdc403348'),
  },
  {
    key: 'sports-outdoors',
    name: 'Sports & Outdoors',
    description: 'Reliable gear for training days, travel, and everything outside.',
    image: image('photo-1517836357463-d25dfeac3438'),
  },
  {
    key: 'accessories',
    name: 'Accessories',
    description: 'Finishing touches that elevate the everyday carry.',
    image: image('photo-1523170335258-f5ed11844a49'),
  },
];

const products = [
  {
    name: 'Aurora Wireless Headphones',
    brand: 'Aurora',
    category: 'electronics',
    price: 2999,
    discountPrice: 2499,
    stock: 35,
    isFeatured: true,
    tags: ['wireless', 'audio', 'premium'],
    image: image('photo-1505740420928-5e560c06d30e'),
    description:
      'Immersive over-ear sound with soft memory-foam cushions and up to 30 hours of playback. A clean, minimal design that works from morning commutes to late-night focus sessions.',
  },
  {
    name: 'Pulse Smartwatch Pro',
    brand: 'Pulse',
    category: 'electronics',
    price: 4999,
    discountPrice: 4299,
    stock: 24,
    isFeatured: true,
    tags: ['fitness', 'wearable', 'smartwatch'],
    image: image('photo-1523275335684-37898b6baf30'),
    description:
      'Track workouts, heart rate, sleep, and daily activity from a bright always-on display. Lightweight enough for all-day wear with a comfortable, quick-release strap.',
  },
  {
    name: 'Nimbus Ultrabook 14',
    brand: 'Nimbus',
    category: 'electronics',
    price: 74999,
    discountPrice: 69999,
    stock: 12,
    isFeatured: true,
    tags: ['laptop', 'work', 'portable'],
    image: image('photo-1496181133206-80ce9b88a853'),
    description:
      'A slim, quiet laptop for work and study with a sharp 14-inch display, fast storage, and all-day battery life. Built for people who move between desks, cafes, and home.',
  },
  {
    name: 'Everyday Cotton Tee',
    brand: 'Common Thread',
    category: 'fashion',
    price: 799,
    discountPrice: 599,
    stock: 100,
    isFeatured: false,
    tags: ['cotton', 'basic', 'unisex'],
    image: image('photo-1521572163474-6864f9cf17ab'),
    description:
      'A breathable, midweight cotton tee with a relaxed fit and clean finish. The kind of everyday staple that layers easily and gets softer with every wash.',
  },
  {
    name: 'Urban Street Sneakers',
    brand: 'Northline',
    category: 'fashion',
    price: 3299,
    discountPrice: 2799,
    stock: 45,
    isFeatured: true,
    tags: ['sneakers', 'street', 'comfort'],
    image: image('photo-1542291026-7eec264c27ff'),
    description:
      'Cushioned everyday sneakers with a durable outsole and a modern low-profile silhouette. Designed for long walks, casual weekends, and everything in between.',
  },
  {
    name: 'Minimal Canvas Backpack',
    brand: 'Northline',
    category: 'fashion',
    price: 1899,
    discountPrice: 1499,
    stock: 30,
    isFeatured: false,
    tags: ['backpack', 'travel', 'canvas'],
    image: image('photo-1553062407-98eeb64c6a62'),
    description:
      'A tidy canvas backpack with a padded laptop sleeve, secure zip pockets, and comfortable straps. Simple enough for daily use and roomy enough for a short trip.',
  },
  {
    name: 'Halo Desk Lamp',
    brand: 'Halo Home',
    category: 'home-living',
    price: 2499,
    discountPrice: 1999,
    stock: 22,
    isFeatured: true,
    tags: ['lighting', 'desk', 'minimal'],
    image: image('photo-1507473885765-e6ed057f782c'),
    description:
      'A warm, adjustable desk lamp with a slim metal body and soft diffused light. It brings a calm, focused glow to workspaces, bedside tables, and reading corners.',
  },
  {
    name: 'Nordic Ceramic Mug Set',
    brand: 'Halo Home',
    category: 'home-living',
    price: 1299,
    discountPrice: 0,
    stock: 50,
    isFeatured: false,
    tags: ['ceramic', 'kitchen', 'gift'],
    image: image('photo-1514228742587-6b1558fcca3d'),
    description:
      'A set of four stoneware mugs with a smooth matte glaze and comfortable handle. Made for slow mornings, shared coffee, and everyday ritual.',
  },
  {
    name: 'Cloud Lounge Chair',
    brand: 'Halo Home',
    category: 'home-living',
    price: 12999,
    discountPrice: 10999,
    stock: 8,
    isFeatured: false,
    tags: ['furniture', 'lounge', 'comfort'],
    image: image('photo-1503602642458-232111445657'),
    description:
      'A soft lounge chair with generous cushions and a supportive frame. An inviting spot for reading, resting, and slowing down at the end of the day.',
  },
  {
    name: 'Botanical Face Serum',
    brand: 'Luma',
    category: 'beauty-care',
    price: 1199,
    discountPrice: 999,
    stock: 60,
    isFeatured: true,
    tags: ['skincare', 'serum', 'hydrating'],
    image: image('photo-1556228578-8c89e6adf883'),
    description:
      'A lightweight daily serum with botanical extracts and hyaluronic acid to support soft, hydrated skin. Absorbs quickly and layers neatly under moisturiser or makeup.',
  },
  {
    name: 'Velvet Matte Lipstick',
    brand: 'Luma',
    category: 'beauty-care',
    price: 699,
    discountPrice: 549,
    stock: 75,
    isFeatured: false,
    tags: ['makeup', 'lipstick', 'matte'],
    image: image('photo-1586495777744-4413f21062fa'),
    description:
      'A smooth, buildable matte lipstick with rich pigment and a comfortable finish. Designed to wear well through the day without feeling dry.',
  },
  {
    name: 'Citrus Body Wash',
    brand: 'Luma',
    category: 'beauty-care',
    price: 499,
    discountPrice: 399,
    stock: 90,
    isFeatured: false,
    tags: ['body care', 'citrus', 'daily'],
    image: image('photo-1608248543803-ba4f8c70ae0b'),
    description:
      'A gentle daily body wash with a fresh citrus scent and a soft, creamy lather. Cleans without leaving skin tight or dry.',
  },
  {
    name: 'FlexGrip Yoga Mat',
    brand: 'Stride',
    category: 'sports-outdoors',
    price: 1599,
    discountPrice: 1299,
    stock: 40,
    isFeatured: true,
    tags: ['yoga', 'fitness', 'non-slip'],
    image: image('photo-1601925260368-ae2f83cf8b7f'),
    description:
      'A cushioned, non-slip yoga mat with a comfortable grip and easy-clean surface. Light enough to carry to class and supportive enough for daily practice.',
  },
  {
    name: 'TrailBlaze Running Shoes',
    brand: 'Stride',
    category: 'sports-outdoors',
    price: 3999,
    discountPrice: 3499,
    stock: 28,
    isFeatured: false,
    tags: ['running', 'shoes', 'outdoor'],
    image: image('photo-1552674605-db6ffd4facb5'),
    description:
      'Responsive running shoes with breathable mesh and dependable traction. Built for road runs, treadmill sessions, and active weekends.',
  },
  {
    name: 'Steel Insulated Bottle',
    brand: 'Stride',
    category: 'sports-outdoors',
    price: 899,
    discountPrice: 749,
    stock: 70,
    isFeatured: false,
    tags: ['bottle', 'steel', 'travel'],
    image: image('photo-1602143407151-7111542de6e8'),
    description:
      'A double-wall stainless steel bottle that keeps drinks cold for hours. Leak-resistant, easy to carry, and built for training days and travel.',
  },
  {
    name: 'Heritage Leather Watch',
    brand: 'Meridian',
    category: 'accessories',
    price: 5999,
    discountPrice: 4999,
    stock: 18,
    isFeatured: true,
    tags: ['watch', 'leather', 'classic'],
    image: image('photo-1524592094714-0f0654e20314'),
    description:
      'A clean analog watch with a warm leather strap and a timeless dial. A versatile everyday piece that works with both casual and formal outfits.',
  },
  {
    name: 'Meridian Sunglasses',
    brand: 'Meridian',
    category: 'accessories',
    price: 1499,
    discountPrice: 1199,
    stock: 34,
    isFeatured: false,
    tags: ['sunglasses', 'summer', 'uv'],
    image: image('photo-1511499767150-a48a237f0083'),
    description:
      'Lightweight sunglasses with a classic silhouette and UV-protective lenses. Comfortable for long days outside and easy to pair with any outfit.',
  },
  {
    name: 'Slim Leather Wallet',
    brand: 'Meridian',
    category: 'accessories',
    price: 1299,
    discountPrice: 999,
    stock: 48,
    isFeatured: false,
    tags: ['wallet', 'leather', 'minimal'],
    image: image('photo-1627123424574-724758594e93'),
    description:
      'A slim leather wallet with organised card slots and a compact profile. Designed to carry the essentials without adding bulk to your pocket.',
  },
];

const demoUsers = [
  { name: 'Aarav Sharma', email: 'aarav@shopsphere.dev' },
  { name: 'Meera Patel', email: 'meera@shopsphere.dev' },
];

const getOrCreateUser = async ({ name, email }, password) => {
  let user = await User.findOne({ email });

  if (!user) {
    user = await User.create({ name, email, password });
    console.log(`Created demo customer: ${email}`);
  } else {
    if (!user.isActive) {
      user.isActive = true;
      await user.save();
    }
    console.log(`Using existing demo customer: ${email}`);
  }

  return user;
};

const main = async () => {
  if (!process.env.MONGO_URI) {
    console.error(
      'MONGO_URI is not set. Add your MongoDB Atlas connection string to server/.env first.'
    );
    process.exit(1);
  }

  await connectDB();

  const categoryMap = new Map();

  for (const item of categories) {
    let category = await Category.findOne({ name: item.name });

    if (category) {
      category.description = item.description;
      category.image = item.image;
      await category.save();
    } else {
      category = await Category.create(item);
    }

    categoryMap.set(item.key, category);
  }

  console.log(`Seeded ${categoryMap.size} categories.`);

  const productMap = new Map();

  for (const item of products) {
    const category = categoryMap.get(item.category);
    if (!category) {
      throw new Error(`Unknown category key "${item.category}" for product "${item.name}"`);
    }

    const payload = {
      name: item.name,
      description: item.description,
      brand: item.brand,
      category: category._id,
      price: item.price,
      discountPrice: item.discountPrice,
      images: [item.image],
      stock: item.stock,
      isFeatured: item.isFeatured,
      isActive: true,
      tags: item.tags,
    };

    let product = await Product.findOne({ name: item.name });

    if (product) {
      Object.assign(product, payload);
      await product.save();
    } else {
      product = await Product.create(payload);
    }

    productMap.set(item.name, product);
  }

  console.log(`Seeded ${productMap.size} products.`);

  const seedPassword = process.env.SEED_USER_PASSWORD || 'Demo@12345';
  const users = [];

  for (const demoUser of demoUsers) {
    users.push(await getOrCreateUser(demoUser, seedPassword));
  }

  console.log(
    `Demo customer password: ${seedPassword} (change SEED_USER_PASSWORD to customise it on a fresh seed).`
  );

  let reviewCount = 0;
  const seededProducts = [...productMap.values()];

  for (const [productIndex, product] of seededProducts.entries()) {
    for (const [userIndex, user] of users.entries()) {
      const rating = (productIndex + userIndex) % 4 === 0 ? 4 : 5;
      const comment =
        userIndex === 0
          ? `Really happy with the ${product.name}. The quality feels premium and delivery was quick.`
          : `Good value for the price. The ${product.name} matched the description and works well.`;

      await Review.findOneAndUpdate(
        { product: product._id, user: user._id },
        { rating, comment },
        { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true }
      );

      reviewCount += 1;
    }
  }

  for (const product of seededProducts) {
    const stats = await Review.aggregate([
      { $match: { product: product._id } },
      { $group: { _id: '$product', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);

    product.rating = stats[0] ? Math.round(stats[0].avg * 10) / 10 : 0;
    product.numReviews = stats[0] ? stats[0].count : 0;
    await product.save();
  }

  console.log(`Seeded ${reviewCount} product reviews and recalculated ratings.`);

  await mongoose.disconnect();
  console.log('Seed complete. Start the API and open the storefront.');
};

main().catch(async (error) => {
  console.error('Seeding failed:', error.message);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore disconnect errors
  }
  process.exit(1);
});
