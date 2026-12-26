import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Post, Comment } from './models.js';
import { JWT_SECRET, optionalAuth, requireAuth } from './middleware/auth.js';
import { seedIfEmpty } from './seed.js';

const PORT = Number(process.env.PORT || 5000);
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/inkwell_blog';

function slugify(title) {
  const base = String(title || 'post')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 68);
  return base || 'post';
}

function estimateReadTime(text) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

await mongoose.connect(MONGODB_URI);
console.log(`[InkWell MongoDB] Connected to ${mongoose.connection.host}/${mongoose.connection.name}`);
await seedIfEmpty();

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', async (_req, res) => {
  const [users, posts, comments] = await Promise.all([
    User.countDocuments(),
    Post.countDocuments(),
    Comment.countDocuments(),
  ]);
  res.json({
    status: 'ok',
    service: 'InkWell Blog API',
    database: mongoose.connection.name,
    counts: { users, posts, comments },
  });
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, bio } = req.body || {};
    if (!name || !email || !password) return res.status(400).json({ error: 'Name, email, and password are required.' });
    if (String(password).length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    const cleanEmail = String(email).trim().toLowerCase();
    if (await User.findOne({ email: cleanEmail })) return res.status(409).json({ error: 'An account with this email already exists.' });
    const baseUsername = String(name).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'writer';
    let username = baseUsername;
    let suffix = 1;
    while (await User.findOne({ username })) { username = `${baseUsername}${suffix}`; suffix += 1; }
    const colors = ['#0f766e', '#4338ca', '#b45309', '#be123c', '#1d4ed8', '#334155'];
    const user = await User.create({
      name: String(name).trim(),
      username,
      email: cleanEmail,
      passwordHash: bcrypt.hashSync(String(password), 10),
      bio: bio ? String(bio).trim() : 'Writer & reader on InkWell.',
      avatarColor: colors[Math.floor(Math.random() * colors.length)],
    });
    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: { _id: user._id, name: user.name, username: user.username, email: user.email, bio: user.bio, avatarColor: user.avatarColor } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const user = await User.findOne({ email: String(email || '').trim().toLowerCase() });
    if (!user || !bcrypt.compareSync(String(password || ''), user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { _id: user._id, name: user.name, username: user.username, email: user.email, bio: user.bio, avatarColor: user.avatarColor } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => res.json({ user: req.user }));

app.get('/api/posts', optionalAuth, async (req, res) => {
  try {
    const { search, category, sort = 'newest', mine } = req.query;
    const filter = {};
    if (mine === 'true') {
      if (!req.user) return res.status(401).json({ error: 'Sign in required.' });
      filter.author = req.user._id;
    } else {
      filter.status = 'published';
    }
    if (category && category !== 'All') filter.category = String(category);
    if (search && String(search).trim()) {
      const rx = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: rx }, { excerpt: rx }, { content: rx }, { tags: rx }];
    }
    const posts = await Post.find(filter).populate('author', 'name username bio avatarColor').sort({ createdAt: -1 }).lean();
    const postIds = posts.map((p) => p._id);
    const agg = await Comment.aggregate([{ $match: { post: { $in: postIds } } }, { $group: { _id: '$post', count: { $sum: 1 } } }]);
    const countMap = new Map(agg.map((c) => [String(c._id), c.count]));
    const uid = req.user ? String(req.user._id) : null;
    const enriched = posts.map((p) => ({
      ...p,
      likesCount: (p.likes || []).length,
      likedByMe: uid ? (p.likes || []).some((id) => String(id) === uid) : false,
      commentsCount: countMap.get(String(p._id)) || 0,
    }));
    if (sort === 'popular') enriched.sort((a, b) => b.likesCount - a.likesCount || new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ posts: enriched });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/posts/:idOrSlug', optionalAuth, async (req, res) => {
  try {
    const param = req.params.idOrSlug;
    let post = mongoose.Types.ObjectId.isValid(param) ? await Post.findById(param).populate('author', 'name username bio avatarColor').lean() : null;
    if (!post) post = await Post.findOne({ slug: param }).populate('author', 'name username bio avatarColor').lean();
    if (!post) return res.status(404).json({ error: 'Article not found.' });
    const uid = req.user ? String(req.user._id) : null;
    if (post.status === 'draft' && (!uid || String(post.author._id) !== uid)) return res.status(403).json({ error: 'This draft is private.' });
    const comments = await Comment.find({ post: post._id }).populate('author', 'name username avatarColor').sort({ createdAt: -1 }).lean();
    res.json({ post: { ...post, likesCount: (post.likes || []).length, likedByMe: uid ? (post.likes || []).some((id) => String(id) === uid) : false, commentsCount: comments.length }, comments });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/posts', requireAuth, async (req, res) => {
  try {
    const { title, excerpt, content, category = 'Technology', tags = [], coverImage = '', status = 'published' } = req.body || {};
    if (!title || !content) return res.status(400).json({ error: 'Title and content are required.' });
    let slug = slugify(title);
    if (await Post.findOne({ slug })) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    const cleanExcerpt = excerpt && String(excerpt).trim() ? String(excerpt).trim() : String(content).replace(/[#*`>]/g, '').trim().slice(0, 160) + '...';
    const cleanTags = (Array.isArray(tags) ? tags : String(tags).split(',')).map((t) => String(t).trim().toLowerCase()).filter(Boolean).slice(0, 6);
    const created = await Post.create({
      title: String(title).trim(),
      slug,
      excerpt: cleanExcerpt,
      content: String(content),
      category,
      tags: cleanTags,
      coverImage: String(coverImage || '').trim(),
      author: req.user._id,
      status: status === 'draft' ? 'draft' : 'published',
      readTimeMinutes: estimateReadTime(content),
    });
    const populated = await Post.findById(created._id).populate('author', 'name username bio avatarColor').lean();
    res.status(201).json({ post: { ...populated, likesCount: 0, likedByMe: false, commentsCount: 0 } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/posts/:id', requireAuth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Article not found.' });
    if (String(post.author) !== String(req.user._id)) return res.status(403).json({ error: 'Only the author can edit.' });
    const { title, excerpt, content, category, tags, coverImage, status } = req.body || {};
    if (title !== undefined) post.title = String(title).trim();
    if (excerpt !== undefined) post.excerpt = String(excerpt).trim();
    if (content !== undefined) { post.content = String(content); post.readTimeMinutes = estimateReadTime(post.content); }
    if (category !== undefined) post.category = category;
    if (coverImage !== undefined) post.coverImage = String(coverImage).trim();
    if (status === 'published' || status === 'draft') post.status = status;
    if (tags !== undefined) post.tags = (Array.isArray(tags) ? tags : String(tags).split(',')).map((t) => String(t).trim().toLowerCase()).filter(Boolean).slice(0, 6);
    await post.save();
    const populated = await Post.findById(post._id).populate('author', 'name username bio avatarColor').lean();
    res.json({ post: populated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/posts/:id', requireAuth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Article not found.' });
    if (String(post.author) !== String(req.user._id)) return res.status(403).json({ error: 'Only the author can delete.' });
    await Comment.deleteMany({ post: post._id });
    await Post.deleteOne({ _id: post._id });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/posts/:id/like', requireAuth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Article not found.' });
    const uid = String(req.user._id);
    const exists = post.likes.some((id) => String(id) === uid);
    post.likes = exists ? post.likes.filter((id) => String(id) !== uid) : [...post.likes, req.user._id];
    await post.save();
    res.json({ likedByMe: !exists, likesCount: post.likes.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/posts/:id/comments', async (req, res) => {
  const comments = await Comment.find({ post: req.params.id }).populate('author', 'name username avatarColor').sort({ createdAt: -1 }).lean();
  res.json({ comments });
});

app.post('/api/posts/:id/comments', requireAuth, async (req, res) => {
  try {
    const { content } = req.body || {};
    if (!content || !String(content).trim()) return res.status(400).json({ error: 'Comment cannot be empty.' });
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Article not found.' });
    const created = await Comment.create({ post: post._id, author: req.user._id, content: String(content).trim() });
    const populated = await Comment.findById(created._id).populate('author', 'name username avatarColor').lean();
    res.status(201).json({ comment: populated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/comments/:id', requireAuth, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ error: 'Comment not found.' });
    if (String(comment.author) !== String(req.user._id)) return res.status(403).json({ error: 'Only the author can delete.' });
    await Comment.deleteOne({ _id: comment._id });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => console.log(`InkWell Blog API running on http://localhost:${PORT}`));
