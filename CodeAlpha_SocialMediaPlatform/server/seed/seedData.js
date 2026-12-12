import User from '../models/User.js';
import Post from '../models/Post.js';
import Comment from '../models/Comment.js';
import Like from '../models/Like.js';
import Follow from '../models/Follow.js';
import Notification from '../models/Notification.js';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import Bookmark from '../models/Bookmark.js';
import Report from '../models/Report.js';
import { env } from '../config/env.js';
import { extractHashtags, extractMentions } from '../utils/slug.js';
import { recalcPostCounters, recalcUserCounters } from '../services/counterService.js';

export const DEMO_PASSWORD = 'Demo123!';

const photo = (id) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=80`;
const portrait = (seed) =>
  `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(seed)}&backgroundColor=3763ff,06b6d4,1a32e1,22d3ee`;

const daysAgo = (days, hours = 0) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000 - hours * 60 * 60 * 1000);

const demoUsers = [
  {
    name: 'Alex Rivera',
    username: 'alex.rivera',
    email: 'alex@connectsphere.dev',
    bio: 'Product designer crafting calm interfaces. Coffee, typography and long walks.',
    location: 'Barcelona, Spain',
    website: 'https://alexrivera.dev',
  },
  {
    name: 'Maya Chen',
    username: 'maya.chen',
    email: 'maya@connectsphere.dev',
    bio: 'Frontend engineer • building delightful web experiences • plant mom 🌿',
    location: 'Vancouver, Canada',
    website: 'https://mayachen.dev',
  },
  {
    name: 'Sam Okafor',
    username: 'sam.okafor',
    email: 'sam@connectsphere.dev',
    bio: 'Photographer chasing golden hour. Available for travel & editorial work.',
    location: 'Lagos, Nigeria',
    website: '',
  },
  {
    name: 'Luna Martinez',
    username: 'luna.dev',
    email: 'luna@connectsphere.dev',
    bio: 'Full-stack developer. I turn coffee into APIs and ideas into products.',
    location: 'Mexico City, Mexico',
    website: 'https://lunamartinez.io',
  },
  {
    name: 'Noah Kim',
    username: 'noah.kim',
    email: 'noah@connectsphere.dev',
    bio: 'Indie hacker. Shipping small things that make big differences.',
    location: 'Seoul, South Korea',
    website: '',
  },
  {
    name: 'Priya Sharma',
    username: 'priya.sharma',
    email: 'priya@connectsphere.dev',
    bio: 'Data storyteller • turning numbers into narratives • runner',
    location: 'Bengaluru, India',
    website: '',
  },
  {
    name: 'Ethan Wright',
    username: 'ethan.wright',
    email: 'ethan@connectsphere.dev',
    bio: 'Music producer & amateur chef. Sharing sounds and sketches.',
    location: 'London, UK',
    website: 'https://ethanwright.audio',
  },
];

const postsData = [
  {
    author: 'alex.rivera',
    content:
      'Spent the morning redesigning my workspace around one rule: less noise, more focus. The little details make the biggest difference. #design #workspace #minimal',
    media: photo('photo-1499951360447-b19be8fe80f5'),
    days: 0,
    hours: 3,
  },
  {
    author: 'maya.chen',
    content:
      'Hot take: accessibility is not a feature you add at the end — it is the foundation of a good interface. Built a new focus-visible system today and it feels great. #frontend #a11y',
    days: 0,
    hours: 6,
  },
  {
    author: 'sam.okafor',
    content:
      'Golden hour never disappoints. This one is from yesterday’s walk around the coast. #photography #goldenhour #travel',
    media: photo('photo-1500530855697-b586d89ba3ee'),
    days: 1,
    hours: 1,
  },
  {
    author: 'luna.dev',
    content:
      'Shipped the first version of a side project I have been tinkering with for weeks. It is small, it is rough, and I love it. #buildinpublic #sideproject',
    days: 1,
    hours: 5,
  },
  {
    author: 'noah.kim',
    content:
      'Reminder: you do not need a perfect plan to start. You need a first step and the willingness to adjust. #mindset #indiehacker',
    days: 2,
    hours: 2,
  },
  {
    author: 'priya.sharma',
    content:
      'Charts should answer a question, not start a scavenger hunt. A small checklist I use before publishing any dashboard. #dataviz #analytics',
    media: photo('photo-1551288049-bebda4e38f71'),
    days: 2,
    hours: 7,
  },
  {
    author: 'ethan.wright',
    content:
      'New track sketch. Warm bass, dusty drums, a little bit of chaos. Let me know what it makes you feel. #music #producer',
    days: 3,
    hours: 3,
  },
  {
    author: 'alex.rivera',
    content:
      'Design systems are conversations, not documents. The best components are the ones your team actually enjoys using. #designsystems #ux',
    days: 3,
    hours: 9,
  },
  {
    author: 'maya.chen',
    content:
      'Coffee, a fresh branch, and a bug that finally makes sense. Today is going to be a good day. #devlife #coding',
    media: photo('photo-1515378791036-0648a3ef77b2'),
    days: 4,
    hours: 2,
  },
  {
    author: 'sam.okafor',
    content:
      'Street textures in the old town. I could photograph doors and windows forever. #streetphotography #details',
    media: photo('photo-1519681393784-d120267933ba'),
    days: 5,
    hours: 4,
  },
  {
    author: 'luna.dev',
    content:
      'PSA: your API should return useful error messages. Future you (and every client developer) will thank you. #api #backend @maya.chen',
    days: 6,
    hours: 1,
  },
  {
    author: 'noah.kim',
    content:
      'The best productivity system is the one you will actually use tomorrow. Keep it boring. Keep it simple. #productivity',
    days: 7,
    hours: 5,
  },
  {
    author: 'priya.sharma',
    content:
      'Morning run, clear head, better decisions. Movement is part of the workflow. #running #habits',
    media: photo('photo-1476480862126-209bfaa8edc8'),
    days: 8,
    hours: 2,
  },
  {
    author: 'ethan.wright',
    content:
      'Cooked for friends tonight. No recipe, just instinct, garlic and a lot of patience. #food #weekend',
    media: photo('photo-1504674900247-0877df9cc836'),
    days: 9,
    hours: 6,
  },
];

const commentPool = [
  'This is such a thoughtful take. Saved it.',
  'The details here are immaculate. 🔥',
  'Needed to read this today, thank you!',
  'Beautiful shot. What camera did you use?',
  'Adding this to my weekly reading list.',
  'Okay this is genuinely inspiring.',
  'The palette on this one is perfect.',
  'Could not agree more. Consistency wins.',
  'This made me open my editor immediately.',
  'Love the energy here. Keep sharing!',
];

export const seedDatabase = async ({ log = console.log } = {}) => {
  log('[seed] Clearing existing data...');
  await Promise.all([
    Report.deleteMany({}),
    Message.deleteMany({}),
    Conversation.deleteMany({}),
    Notification.deleteMany({}),
    Bookmark.deleteMany({}),
    Like.deleteMany({}),
    Comment.deleteMany({}),
    Follow.deleteMany({}),
    Post.deleteMany({}),
    User.deleteMany({}),
  ]);

  log('[seed] Creating users...');
  const admin = await User.create({
    name: 'ConnectSphere Admin',
    username: env.seed.adminUsername,
    email: env.seed.adminEmail,
    password: env.seed.adminPassword,
    role: 'admin',
    emailVerified: true,
    bio: 'Keeping the sphere safe and welcoming.',
    location: 'The Cloud',
  });

  const users = [admin];
  for (const [index, data] of demoUsers.entries()) {
    const user = await User.create({
      ...data,
      password: DEMO_PASSWORD,
      emailVerified: true,
      avatar: { url: portrait(data.username) },
      cover: {
        url: photo([
          'photo-1517245386807-bb43f82c33c4',
          'photo-1498050108023-c5249f4df085',
          'photo-1518770660439-4636190af475',
          'photo-1504384308090-c894fdcc538d',
        ][index % 4]),
      },
      createdAt: daysAgo(40 - index * 3),
    });
    users.push(user);
  }

  const byUsername = new Map(users.map((user) => [user.username, user]));

  log('[seed] Creating posts...');
  const posts = [];
  for (const data of postsData) {
    const author = byUsername.get(data.author);
    const createdAt = daysAgo(data.days, data.hours);
    const post = await Post.create({
      author: author._id,
      content: data.content,
      media: data.media ? [{ url: data.media, type: 'image' }] : [],
      tags: extractHashtags(data.content),
      mentions: extractMentions(data.content)
        .map((username) => byUsername.get(username)?._id)
        .filter(Boolean),
      createdAt,
      updatedAt: createdAt,
    });
    posts.push(post);
  }

  log('[seed] Creating follows, likes, comments, bookmarks...');
  const followPairs = [
    ['alex.rivera', 'maya.chen'],
    ['alex.rivera', 'sam.okafor'],
    ['alex.rivera', 'luna.dev'],
    ['maya.chen', 'alex.rivera'],
    ['maya.chen', 'luna.dev'],
    ['maya.chen', 'priya.sharma'],
    ['sam.okafor', 'alex.rivera'],
    ['sam.okafor', 'ethan.wright'],
    ['luna.dev', 'alex.rivera'],
    ['luna.dev', 'maya.chen'],
    ['luna.dev', 'noah.kim'],
    ['noah.kim', 'luna.dev'],
    ['noah.kim', 'alex.rivera'],
    ['priya.sharma', 'maya.chen'],
    ['priya.sharma', 'sam.okafor'],
    ['ethan.wright', 'sam.okafor'],
    ['ethan.wright', 'priya.sharma'],
    [env.seed.adminUsername, 'alex.rivera'],
    [env.seed.adminUsername, 'maya.chen'],
  ];

  const follows = await Follow.insertMany(
    followPairs.map(([followerName, followingName], index) => ({
      follower: byUsername.get(followerName)._id,
      following: byUsername.get(followingName)._id,
      createdAt: daysAgo(15 - index * 0.5),
    })),
  );

  const likeDocs = [];
  const seenLikes = new Set();
  posts.forEach((post, postIndex) => {
    users.forEach((user, userIndex) => {
      const shouldLike = String(post.author) !== String(user._id) && (postIndex + userIndex) % 3 !== 0;
      if (!shouldLike) return;
      const key = `${post._id}:${user._id}`;
      if (seenLikes.has(key)) return;
      seenLikes.add(key);
      likeDocs.push({
        user: user._id,
        post: post._id,
        createdAt: daysAgo(Math.max(0.2, 8 - postIndex * 0.4)),
      });
    });
  });
  const likes = await Like.insertMany(likeDocs);

  const commentDocs = [];
  posts.forEach((post, postIndex) => {
    const count = 2 + (postIndex % 3);
    for (let i = 0; i < count; i += 1) {
      const author = users[(postIndex + i + 1) % users.length];
      if (String(author._id) === String(post.author)) continue;
      commentDocs.push({
        post: post._id,
        author: author._id,
        content: commentPool[(postIndex + i) % commentPool.length],
        createdAt: daysAgo(Math.max(0.1, 6 - postIndex * 0.3 - i * 0.05)),
      });
    }
  });
  const comments = await Comment.insertMany(commentDocs);

  const bookmarkDocs = [];
  posts.forEach((post, postIndex) => {
    const user = users[(postIndex + 2) % users.length];
    if (String(user._id) === String(post.author)) return;
    bookmarkDocs.push({ user: user._id, post: post._id, createdAt: daysAgo(2) });
  });
  await Bookmark.insertMany(bookmarkDocs);

  log('[seed] Creating notifications...');
  const notifications = [];
  follows.slice(0, 10).forEach((follow, index) => {
    notifications.push({
      recipient: follow.following,
      sender: follow.follower,
      type: 'follow',
      read: index % 3 === 0,
      createdAt: daysAgo(1, index),
    });
  });
  likes.slice(0, 12).forEach((like, index) => {
    const post = posts.find((item) => String(item._id) === String(like.post));
    if (!post || String(post.author) === String(like.user)) return;
    notifications.push({
      recipient: post.author,
      sender: like.user,
      type: 'like',
      post: post._id,
      read: index % 2 === 0,
      createdAt: daysAgo(0.5, index),
    });
  });
  comments.slice(0, 8).forEach((comment, index) => {
    const post = posts.find((item) => String(item._id) === String(comment.post));
    if (!post || String(post.author) === String(comment.author)) return;
    notifications.push({
      recipient: post.author,
      sender: comment.author,
      type: 'comment',
      post: post._id,
      comment: comment._id,
      message: comment.content.slice(0, 120),
      read: index % 2 === 1,
      createdAt: daysAgo(0.4, index),
    });
  });
  await Notification.insertMany(notifications);

  log('[seed] Creating conversations and messages...');
  const chatPairs = [
    ['alex.rivera', 'maya.chen', ['Hey Maya! Loved your accessibility thread.', 'Thanks Alex! Want to pair on the design tokens next week?', 'Absolutely — Tuesday works for me.']],
    ['alex.rivera', 'sam.okafor', ['Those coast shots are unreal.', 'Thanks! Golden hour did all the work.', 'Where was that taken?']],
    ['maya.chen', 'luna.dev', ['Your API post saved me an hour today.', 'Ha! Glad it helped. Error messages matter.', 'Coffee sometime to talk architecture?']],
    [env.seed.adminUsername, 'alex.rivera', ['Welcome to ConnectSphere! Let me know if you need anything.', 'Thank you! The platform feels great already.']],
  ];

  for (const [a, b, texts] of chatPairs) {
    const participants = [byUsername.get(a)._id, byUsername.get(b)._id];
    const conversation = await Conversation.create({ participants, lastMessageAt: daysAgo(0.2) });

    let lastMessage = null;
    for (const [index, text] of texts.entries()) {
      lastMessage = await Message.create({
        conversation: conversation._id,
        sender: participants[index % 2],
        text,
        readBy: index < texts.length - 1 ? participants : [participants[index % 2]],
        createdAt: daysAgo(0.2, (texts.length - index) * 0.2),
      });
    }
    conversation.lastMessage = lastMessage._id;
    conversation.lastMessageAt = lastMessage.createdAt;
    await conversation.save();
  }

  log('[seed] Creating a sample report...');
  const reportedPost = posts[4];
  await Report.create({
    reporter: byUsername.get('priya.sharma')._id,
    post: reportedPost._id,
    reason: 'spam',
    details: 'Sample report created by the seed script for admin moderation testing.',
  });

  log('[seed] Recalculating counters...');
  await Promise.all([
    recalcPostCounters(posts.map((post) => post._id)),
    recalcUserCounters(users.map((user) => user._id)),
  ]);

  const summary = {
    admin: { email: env.seed.adminEmail, password: env.seed.adminPassword, username: env.seed.adminUsername },
    demoPassword: DEMO_PASSWORD,
    demoUsers: demoUsers.map((user) => ({ email: user.email, username: user.username })),
    counts: {
      users: users.length,
      posts: posts.length,
      comments: comments.length,
      likes: likes.length,
      follows: follows.length,
      notifications: notifications.length,
    },
  };

  log('[seed] Done.');
  return summary;
};
