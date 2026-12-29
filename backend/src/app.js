import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Community, Post, Comment, Answer } from './models.js';
import { JWT_SECRET, optionalAuth, requireAuth } from './middleware/auth.js';
import { seedIfEmpty } from './seed.js';
import { attachMemoryRoutes } from './memoryRoutes.js';

const USE_MEMORY_DB = !process.env.MONGODB_URI || process.env.USE_MEMORY_DB === 'true';

let connectPromise = null;
let seeded = false;

export async function ensureConnected() {
  if (USE_MEMORY_DB) return null;
  const mongoUri = process.env.MONGODB_URI;
  if (mongoose.connection.readyState === 1) {
    if (!seeded) {
      seeded = true;
      await seedIfEmpty().catch((e) => {
        seeded = false;
        throw e;
      });
    }
    return mongoose.connection;
  }
  if (!connectPromise) {
    connectPromise = mongoose
      .connect(mongoUri, {
        serverSelectionTimeoutMS: 10000,
        bufferCommands: false,
      })
      .then(async (conn) => {
        console.log(`[InkWell MongoDB] Connected to ${conn.connection.host}/${conn.connection.name}`);
        if (!seeded) {
          seeded = true;
          await seedIfEmpty().catch((e) => {
            seeded = false;
            console.error('[InkWell Seed Error]', e.message);
          });
        }
        return conn.connection;
      })
      .catch((err) => {
        connectPromise = null;
        throw err;
      });
  }
  return connectPromise;
}

function slugify(text, maxLen = 68) {
  const base = String(text || 'post')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, maxLen);
  return base || 'post';
}

function estimateReadTime(text) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

function computeVoteMeta(doc, uid) {
  const upvotes = Array.isArray(doc.upvotes) && doc.upvotes.length > 0
    ? doc.upvotes
    : (Array.isArray(doc.likes) ? doc.likes : []);
  const downvotes = Array.isArray(doc.downvotes) ? doc.downvotes : [];
  const upSet = new Set(upvotes.map((id) => String(id)));
  const downSet = new Set(downvotes.map((id) => String(id)));
  let myVote = 0;
  if (uid) {
    if (upSet.has(uid)) myVote = 1;
    else if (downSet.has(uid)) myVote = -1;
  }
  const upvotesCount = upSet.size;
  const downvotesCount = downSet.size;
  const score = upvotesCount - downvotesCount;
  return {
    upvotesCount,
    downvotesCount,
    score,
    myVote,
    likesCount: score,
    likedByMe: myVote === 1,
  };
}

function applyVoteToggle(doc, userId, value) {
  if ((!doc.upvotes || doc.upvotes.length === 0) && doc.likes && doc.likes.length > 0) {
    doc.upvotes = [...doc.likes];
  }
  const uid = String(userId);
  const upIds = (doc.upvotes || []).map(String);
  const downIds = (doc.downvotes || []).map(String);
  const wasUp = upIds.includes(uid);
  const wasDown = downIds.includes(uid);

  const nextUp = upIds.filter((id) => id !== uid);
  const nextDown = downIds.filter((id) => id !== uid);

  let myVote = 0;
  if (value === 1) {
    if (!wasUp) { nextUp.push(uid); myVote = 1; }
  } else if (value === -1) {
    if (!wasDown) { nextDown.push(uid); myVote = -1; }
  }

  doc.upvotes = nextUp;
  doc.downvotes = nextDown;
  if ('likes' in doc) doc.likes = nextUp;

  return {
    upvotesCount: nextUp.length,
    downvotesCount: nextDown.length,
    score: nextUp.length - nextDown.length,
    myVote,
    likesCount: nextUp.length - nextDown.length,
    likedByMe: myVote === 1,
  };
}

function computeHotScore(score, engagement, createdAt) {
  const ageHours = Math.max(0, (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60));
  return (score + engagement * 0.5 + 1) / Math.pow(ageHours + 2, 1.35);
}

function enrichComment(c, uid) {
  const vote = computeVoteMeta(c, uid);
  return {
    _id: c._id,
    post: c.post,
    author: c.author,
    parentComment: c.parentComment || null,
    content: c.content,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    ...vote,
  };
}

function enrichAnswer(a, uid) {
  const vote = computeVoteMeta(a, uid);
  return {
    _id: a._id,
    question: a.question,
    author: a.author,
    content: a.content,
    isAccepted: Boolean(a.isAccepted),
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
    ...vote,
  };
}

function enrichPost(p, uid, commentCountMap, answerCountMap) {
  const vote = computeVoteMeta(p, uid);
  const commentsCount = commentCountMap.get(String(p._id)) || 0;
  const answersCount = answerCountMap.get(String(p._id)) || 0;
  const engagement = commentsCount + answersCount * 1.5;
  return {
    _id: p._id,
    type: p.type || 'article',
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt,
    content: p.content,
    category: p.category,
    community: p.community || null,
    tags: p.tags || [],
    coverImage: p.coverImage || '',
    author: p.author,
    status: p.status,
    acceptedAnswer: p.acceptedAnswer || null,
    hasAcceptedAnswer: Boolean(p.acceptedAnswer),
    readTimeMinutes: p.readTimeMinutes || 1,
    views: p.views || 0,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    commentsCount,
    answersCount,
    hotScore: computeHotScore(vote.score, engagement, p.createdAt),
    ...vote,
  };
}

async function resolveCommunity(input) {
  if (!input) return null;
  const s = String(input).trim();
  if (mongoose.Types.ObjectId.isValid(s)) {
    const byId = await Community.findById(s);
    if (byId) return byId;
  }
  const bySlug = await Community.findOne({ slug: s.toLowerCase() });
  if (bySlug) return bySlug;
  return Community.findOne({ slug: slugify(s, 48) });
}

export const app = express();

// Normalize Netlify Functions path prefix so routes work identically locally and on Netlify
app.use((req, _res, next) => {
  if (req.url.startsWith('/.netlify/functions/api')) {
    req.url = '/api' + req.url.slice('/.netlify/functions/api'.length);
  }
  next();
});

const allowedOrigin = process.env.FRONTEND_URL || null;
app.use(
  cors(
    allowedOrigin
      ? { origin: [allowedOrigin, 'http://localhost:5173', 'http://localhost:5174'], credentials: true }
      : undefined
  )
);
app.use(express.json({ limit: '5mb' }));

// Mount temporary in-memory DB routes when MONGODB_URI is not set, or real MongoDB routes when configured
if (USE_MEMORY_DB) {
  console.log('[InkWell] Running with built-in temporary in-memory database (no external DB required).');
  attachMemoryRoutes(app);
} else {
// Ensure DB connection before API handlers (essential for serverless cold starts)
app.use(async (_req, res, next) => {
  try {
    await ensureConnected();
    return next();
  } catch (err) {
    console.error('[InkWell DB Error]', err.message);
    return res.status(503).json({ error: 'Database unavailable. Check MONGODB_URI configuration.' });
  }
});

// Health check
app.get('/api/health', async (_req, res) => {
  const [users, communities, posts, comments, answers] = await Promise.all([
    User.countDocuments(),
    Community.countDocuments(),
    Post.countDocuments(),
    Comment.countDocuments(),
    Answer.countDocuments(),
  ]);
  res.json({
    status: 'ok',
    service: 'InkWell Hybrid API',
    database: mongoose.connection.name,
    counts: { users, communities, posts, comments, answers },
  });
});

// Auth routes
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
      passwordHash: await bcrypt.hash(String(password), 10),
      bio: bio ? String(bio).trim() : 'Writer, thinker & contributor on InkWell.',
      avatarColor: colors[Math.floor(Math.random() * colors.length)],
    });
    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({
      token,
      user: { _id: user._id, name: user.name, username: user.username, email: user.email, bio: user.bio, avatarColor: user.avatarColor },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const user = await User.findOne({ email: String(email || '').trim().toLowerCase() });
    if (!user || !(await bcrypt.compare(String(password || ''), user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });
    res.json({
      token,
      user: { _id: user._id, name: user.name, username: user.username, email: user.email, bio: user.bio, avatarColor: user.avatarColor },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => res.json({ user: req.user }));

// Communities (Reddit-style)
app.get('/api/communities', optionalAuth, async (req, res) => {
  try {
    const uid = req.user ? String(req.user._id) : null;
    const communities = await Community.find().sort({ name: 1 }).lean();
    const postAgg = await Post.aggregate([
      { $match: { status: 'published', community: { $ne: null } } },
      { $group: { _id: '$community', count: { $sum: 1 } } },
    ]);
    const postCountMap = new Map(postAgg.map((x) => [String(x._id), x.count]));
    const enriched = communities.map((c) => ({
      _id: c._id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      accentColor: c.accentColor || '#0f766e',
      membersCount: (c.members || []).length,
      postsCount: postCountMap.get(String(c._id)) || 0,
      isMember: uid ? (c.members || []).some((m) => String(m) === uid) : false,
      createdAt: c.createdAt,
    }));
    enriched.sort((a, b) => b.postsCount - a.postsCount || b.membersCount - a.membersCount || a.name.localeCompare(b.name));
    res.json({ communities: enriched });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/communities/:slug', optionalAuth, async (req, res) => {
  try {
    const uid = req.user ? String(req.user._id) : null;
    const c = await resolveCommunity(req.params.slug);
    if (!c) return res.status(404).json({ error: 'Community not found.' });
    const [postsCount, questionsCount, discussionsCount, articlesCount] = await Promise.all([
      Post.countDocuments({ community: c._id, status: 'published' }),
      Post.countDocuments({ community: c._id, status: 'published', type: 'question' }),
      Post.countDocuments({ community: c._id, status: 'published', type: 'discussion' }),
      Post.countDocuments({ community: c._id, status: 'published', type: { $in: ['article', null] } }),
    ]);
    res.json({
      community: {
        _id: c._id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        accentColor: c.accentColor || '#0f766e',
        membersCount: (c.members || []).length,
        postsCount,
        questionsCount,
        discussionsCount,
        articlesCount,
        isMember: uid ? (c.members || []).some((m) => String(m) === uid) : false,
        createdAt: c.createdAt,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/communities', requireAuth, async (req, res) => {
  try {
    const { name, description = '', accentColor = '#0f766e' } = req.body || {};
    if (!name || String(name).trim().length < 2) {
      return res.status(400).json({ error: 'Community name must be at least 2 characters.' });
    }
    const cleanName = String(name).trim().slice(0, 48);
    const slug = slugify(cleanName, 48);
    if (await Community.findOne({ slug })) {
      return res.status(409).json({ error: `Community c/${slug} already exists.` });
    }
    const created = await Community.create({
      name: cleanName,
      slug,
      description: String(description || '').trim().slice(0, 400),
      accentColor: String(accentColor || '#0f766e'),
      creator: req.user._id,
      members: [req.user._id],
    });
    res.status(201).json({
      community: {
        _id: created._id,
        name: created.name,
        slug: created.slug,
        description: created.description,
        accentColor: created.accentColor,
        membersCount: 1,
        postsCount: 0,
        isMember: true,
        createdAt: created.createdAt,
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/communities/:slug/join', requireAuth, async (req, res) => {
  try {
    const c = await resolveCommunity(req.params.slug);
    if (!c) return res.status(404).json({ error: 'Community not found.' });
    const uid = String(req.user._id);
    const isMember = (c.members || []).some((m) => String(m) === uid);
    c.members = isMember
      ? c.members.filter((m) => String(m) !== uid)
      : [...c.members, req.user._id];
    await c.save();
    res.json({ isMember: !isMember, membersCount: c.members.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Posts feed (Articles, Discussions, Questions)
app.get('/api/posts', optionalAuth, async (req, res) => {
  try {
    const { search, category, community, type = 'all', sort = 'hot', mine, joinedOnly, author } = req.query;
    const filter = {};
    const uid = req.user ? String(req.user._id) : null;

    if (mine === 'true') {
      if (!req.user) return res.status(401).json({ error: 'Sign in required.' });
      filter.author = req.user._id;
    } else {
      filter.status = 'published';
    }

    if (author && String(author).trim()) {
      const targetUser = await User.findOne({ username: String(author).trim().toLowerCase() }).lean();
      if (!targetUser) return res.json({ posts: [] });
      filter.author = targetUser._id;
    }

    if (type && type !== 'all') {
      if (type === 'article') filter.type = { $in: ['article', null] };
      else if (['discussion', 'question'].includes(String(type))) filter.type = String(type);
    }

    if (community && String(community).trim() && community !== 'all') {
      const comm = await resolveCommunity(community);
      if (!comm) return res.json({ posts: [] });
      filter.community = comm._id;
    } else if (joinedOnly === 'true') {
      if (!req.user) return res.status(401).json({ error: 'Sign in required.' });
      const joined = await Community.find({ members: req.user._id }).select('_id').lean();
      filter.community = { $in: joined.map((j) => j._id) };
    } else if (category && category !== 'All') {
      filter.category = String(category);
    }

    if (search && String(search).trim()) {
      const rx = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: rx }, { excerpt: rx }, { content: rx }, { tags: rx }];
    }

    const posts = await Post.find(filter)
      .populate('author', 'name username bio avatarColor')
      .populate('community', 'name slug accentColor')
      .sort({ createdAt: -1 })
      .lean();

    const postIds = posts.map((p) => p._id);
    const [commentAgg, answerAgg] = await Promise.all([
      Comment.aggregate([{ $match: { post: { $in: postIds } } }, { $group: { _id: '$post', count: { $sum: 1 } } }]),
      Answer.aggregate([{ $match: { question: { $in: postIds } } }, { $group: { _id: '$question', count: { $sum: 1 } } }]),
    ]);
    const commentMap = new Map(commentAgg.map((c) => [String(c._id), c.count]));
    const answerMap = new Map(answerAgg.map((a) => [String(a._id), a.count]));

    let enriched = posts.map((p) => enrichPost(p, uid, commentMap, answerMap));

    if (sort === 'unanswered') {
      enriched = enriched.filter((p) => p.type === 'question' && p.answersCount === 0);
      enriched.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (sort === 'top' || sort === 'popular') {
      enriched.sort((a, b) => b.score - a.score || (b.commentsCount + b.answersCount) - (a.commentsCount + a.answersCount) || new Date(b.createdAt) - new Date(a.createdAt));
    } else if (sort === 'hot') {
      enriched.sort((a, b) => b.hotScore - a.hotScore);
    } else {
      enriched.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    res.json({ posts: enriched });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Single post detail (with comments + answers)
app.get('/api/posts/:idOrSlug', optionalAuth, async (req, res) => {
  try {
    const param = req.params.idOrSlug;
    let postDoc = mongoose.Types.ObjectId.isValid(param) ? await Post.findById(param) : null;
    if (!postDoc) postDoc = await Post.findOne({ slug: param });
    if (!postDoc) return res.status(404).json({ error: 'Post not found.' });

    const uid = req.user ? String(req.user._id) : null;
    if (postDoc.status === 'draft' && (!uid || String(postDoc.author) !== uid)) {
      return res.status(403).json({ error: 'This draft is private.' });
    }

    await Post.updateOne({ _id: postDoc._id }, { $inc: { views: 1 } });

    const post = await Post.findById(postDoc._id)
      .populate('author', 'name username bio avatarColor')
      .populate('community', 'name slug accentColor description members')
      .lean();

    const [rawComments, rawAnswers] = await Promise.all([
      Comment.find({ post: post._id }).populate('author', 'name username avatarColor').sort({ createdAt: 1 }).lean(),
      Answer.find({ question: post._id }).populate('author', 'name username bio avatarColor').sort({ createdAt: -1 }).lean(),
    ]);

    const comments = rawComments.map((c) => enrichComment(c, uid));
    const answers = rawAnswers
      .map((a) => enrichAnswer(a, uid))
      .sort((a, b) => (b.isAccepted ? 1 : 0) - (a.isAccepted ? 1 : 0) || b.score - a.score || new Date(b.createdAt) - new Date(a.createdAt));

    const commentMap = new Map([[String(post._id), comments.length]]);
    const answerMap = new Map([[String(post._id), answers.length]]);

    const communitySummary = post.community
      ? {
          _id: post.community._id,
          name: post.community.name,
          slug: post.community.slug,
          accentColor: post.community.accentColor || '#0f766e',
          description: post.community.description || '',
          membersCount: (post.community.members || []).length,
          isMember: uid ? (post.community.members || []).some((m) => String(m) === uid) : false,
        }
      : null;

    res.json({
      post: { ...enrichPost(post, uid, commentMap, answerMap), community: communitySummary },
      comments,
      answers,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create post
app.post('/api/posts', requireAuth, async (req, res) => {
  try {
    const {
      type = 'article',
      title,
      excerpt,
      content = '',
      category = 'Technology',
      community,
      tags = [],
      coverImage = '',
      status = 'published',
    } = req.body || {};

    const cleanType = ['article', 'discussion', 'question'].includes(type) ? type : 'article';
    if (!title || !String(title).trim()) return res.status(400).json({ error: 'Title is required.' });
    if (cleanType === 'article' && !String(content).trim()) {
      return res.status(400).json({ error: 'Articles require body content.' });
    }

    let resolvedCommunity = await resolveCommunity(community || category);
    if (!resolvedCommunity) resolvedCommunity = await resolveCommunity('technology');

    let slug = slugify(title);
    if (await Post.findOne({ slug })) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;

    const stripped = String(content || '').replace(/[#*`>]/g, '').trim();
    const cleanExcerpt = excerpt && String(excerpt).trim()
      ? String(excerpt).trim()
      : stripped
        ? stripped.slice(0, 165) + (stripped.length > 165 ? '...' : '')
        : '';

    const cleanTags = (Array.isArray(tags) ? tags : String(tags).split(','))
      .map((t) => String(t).trim().toLowerCase().replace(/^#/, ''))
      .filter(Boolean)
      .slice(0, 6);

    const created = await Post.create({
      type: cleanType,
      title: String(title).trim(),
      slug,
      excerpt: cleanExcerpt,
      content: String(content || ''),
      category: resolvedCommunity ? resolvedCommunity.name : String(category || 'Technology'),
      community: resolvedCommunity ? resolvedCommunity._id : null,
      tags: cleanTags,
      coverImage: String(coverImage || '').trim(),
      author: req.user._id,
      upvotes: [req.user._id],
      downvotes: [],
      likes: [req.user._id],
      status: status === 'draft' ? 'draft' : 'published',
      readTimeMinutes: estimateReadTime(content || title),
    });

    const populated = await Post.findById(created._id)
      .populate('author', 'name username bio avatarColor')
      .populate('community', 'name slug accentColor')
      .lean();

    res.status(201).json({
      post: enrichPost(populated, String(req.user._id), new Map(), new Map()),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update post
app.put('/api/posts/:id', requireAuth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    if (String(post.author) !== String(req.user._id)) return res.status(403).json({ error: 'Only the author can edit.' });

    const { type, title, excerpt, content, category, community, tags, coverImage, status } = req.body || {};
    if (type && ['article', 'discussion', 'question'].includes(type)) post.type = type;
    if (title !== undefined) post.title = String(title).trim();
    if (excerpt !== undefined) post.excerpt = String(excerpt).trim();
    if (content !== undefined) {
      post.content = String(content);
      post.readTimeMinutes = estimateReadTime(post.content || post.title);
    }
    if (community !== undefined || category !== undefined) {
      const resolved = await resolveCommunity(community || category);
      if (resolved) {
        post.community = resolved._id;
        post.category = resolved.name;
      } else if (category !== undefined) {
        post.category = String(category);
      }
    }
    if (coverImage !== undefined) post.coverImage = String(coverImage).trim();
    if (status === 'published' || status === 'draft') post.status = status;
    if (tags !== undefined) {
      post.tags = (Array.isArray(tags) ? tags : String(tags).split(','))
        .map((t) => String(t).trim().toLowerCase().replace(/^#/, ''))
        .filter(Boolean)
        .slice(0, 6);
    }
    await post.save();

    const populated = await Post.findById(post._id)
      .populate('author', 'name username bio avatarColor')
      .populate('community', 'name slug accentColor')
      .lean();

    res.json({ post: enrichPost(populated, String(req.user._id), new Map(), new Map()) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete post
app.delete('/api/posts/:id', requireAuth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    if (String(post.author) !== String(req.user._id)) return res.status(403).json({ error: 'Only the author can delete.' });
    await Promise.all([
      Comment.deleteMany({ post: post._id }),
      Answer.deleteMany({ question: post._id }),
      Post.deleteOne({ _id: post._id }),
    ]);
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Vote on post
app.post('/api/posts/:id/vote', requireAuth, async (req, res) => {
  try {
    const value = Number(req.body?.value);
    if (value !== 1 && value !== -1) return res.status(400).json({ error: 'Vote value must be 1 or -1.' });
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    const meta = applyVoteToggle(post, req.user._id, value);
    await post.save();
    res.json(meta);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Legacy like endpoint
app.post('/api/posts/:id/like', requireAuth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    const meta = applyVoteToggle(post, req.user._id, 1);
    await post.save();
    res.json(meta);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Threaded comments
app.get('/api/posts/:id/comments', optionalAuth, async (req, res) => {
  try {
    const uid = req.user ? String(req.user._id) : null;
    const raw = await Comment.find({ post: req.params.id })
      .populate('author', 'name username avatarColor')
      .sort({ createdAt: 1 })
      .lean();
    res.json({ comments: raw.map((c) => enrichComment(c, uid)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/posts/:id/comments', requireAuth, async (req, res) => {
  try {
    const { content, parentComment = null } = req.body || {};
    if (!content || !String(content).trim()) return res.status(400).json({ error: 'Comment cannot be empty.' });
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found.' });

    let validParent = null;
    if (parentComment) {
      const parentDoc = await Comment.findOne({ _id: parentComment, post: post._id });
      if (!parentDoc) return res.status(404).json({ error: 'Parent comment not found.' });
      validParent = parentDoc._id;
    }

    const created = await Comment.create({
      post: post._id,
      author: req.user._id,
      parentComment: validParent,
      content: String(content).trim(),
      upvotes: [req.user._id],
      downvotes: [],
    });
    const populated = await Comment.findById(created._id).populate('author', 'name username avatarColor').lean();
    res.status(201).json({ comment: enrichComment(populated, String(req.user._id)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/comments/:id/vote', requireAuth, async (req, res) => {
  try {
    const value = Number(req.body?.value);
    if (value !== 1 && value !== -1) return res.status(400).json({ error: 'Vote value must be 1 or -1.' });
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ error: 'Comment not found.' });
    const meta = applyVoteToggle(comment, req.user._id, value);
    await comment.save();
    res.json(meta);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function deleteCommentTree(rootId) {
  const allToDelete = [rootId];
  let frontier = [rootId];
  while (frontier.length > 0) {
    const children = await Comment.find({ parentComment: { $in: frontier } }).select('_id').lean();
    frontier = children.map((c) => c._id);
    allToDelete.push(...frontier);
  }
  await Comment.deleteMany({ _id: { $in: allToDelete } });
  return allToDelete.map(String);
}

app.delete('/api/comments/:id', requireAuth, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ error: 'Comment not found.' });
    if (String(comment.author) !== String(req.user._id)) return res.status(403).json({ error: 'Only the author can delete.' });
    const deletedIds = await deleteCommentTree(comment._id);
    res.json({ deleted: true, deletedIds });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Quora-style Q&A Answers
app.get('/api/posts/:id/answers', optionalAuth, async (req, res) => {
  try {
    const uid = req.user ? String(req.user._id) : null;
    const raw = await Answer.find({ question: req.params.id })
      .populate('author', 'name username bio avatarColor')
      .sort({ createdAt: -1 })
      .lean();
    const answers = raw
      .map((a) => enrichAnswer(a, uid))
      .sort((a, b) => (b.isAccepted ? 1 : 0) - (a.isAccepted ? 1 : 0) || b.score - a.score || new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ answers });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/posts/:id/answers', requireAuth, async (req, res) => {
  try {
    const { content } = req.body || {};
    if (!content || !String(content).trim()) return res.status(400).json({ error: 'Answer cannot be empty.' });
    const question = await Post.findById(req.params.id);
    if (!question) return res.status(404).json({ error: 'Question not found.' });
    if (question.type !== 'question') return res.status(400).json({ error: 'Answers can only be added to questions.' });

    const created = await Answer.create({
      question: question._id,
      author: req.user._id,
      content: String(content).trim(),
      upvotes: [req.user._id],
      downvotes: [],
    });
    const populated = await Answer.findById(created._id).populate('author', 'name username bio avatarColor').lean();
    res.status(201).json({ answer: enrichAnswer(populated, String(req.user._id)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/answers/:id', requireAuth, async (req, res) => {
  try {
    const { content } = req.body || {};
    if (!content || !String(content).trim()) return res.status(400).json({ error: 'Answer cannot be empty.' });
    const answer = await Answer.findById(req.params.id);
    if (!answer) return res.status(404).json({ error: 'Answer not found.' });
    if (String(answer.author) !== String(req.user._id)) return res.status(403).json({ error: 'Only the author can edit this answer.' });
    answer.content = String(content).trim();
    await answer.save();
    const populated = await Answer.findById(answer._id).populate('author', 'name username bio avatarColor').lean();
    res.json({ answer: enrichAnswer(populated, String(req.user._id)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/answers/:id', requireAuth, async (req, res) => {
  try {
    const answer = await Answer.findById(req.params.id);
    if (!answer) return res.status(404).json({ error: 'Answer not found.' });
    if (String(answer.author) !== String(req.user._id)) return res.status(403).json({ error: 'Only the author can delete this answer.' });
    if (answer.isAccepted) {
      await Post.updateOne({ _id: answer.question, acceptedAnswer: answer._id }, { $set: { acceptedAnswer: null } });
    }
    await Answer.deleteOne({ _id: answer._id });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/answers/:id/vote', requireAuth, async (req, res) => {
  try {
    const value = Number(req.body?.value);
    if (value !== 1 && value !== -1) return res.status(400).json({ error: 'Vote value must be 1 or -1.' });
    const answer = await Answer.findById(req.params.id);
    if (!answer) return res.status(404).json({ error: 'Answer not found.' });
    const meta = applyVoteToggle(answer, req.user._id, value);
    await answer.save();
    res.json(meta);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/answers/:id/accept', requireAuth, async (req, res) => {
  try {
    const answer = await Answer.findById(req.params.id);
    if (!answer) return res.status(404).json({ error: 'Answer not found.' });
    const question = await Post.findById(answer.question);
    if (!question) return res.status(404).json({ error: 'Question not found.' });
    if (String(question.author) !== String(req.user._id)) {
      return res.status(403).json({ error: 'Only the question author can accept an answer.' });
    }
    const willAccept = !answer.isAccepted;
    await Answer.updateMany({ question: question._id }, { $set: { isAccepted: false } });
    answer.isAccepted = willAccept;
    await answer.save();
    question.acceptedAnswer = willAccept ? answer._id : null;
    await question.save();
    res.json({ isAccepted: willAccept, acceptedAnswerId: willAccept ? answer._id : null });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// User profile & karma
app.get('/api/users/:username', optionalAuth, async (req, res) => {
  try {
    const uid = req.user ? String(req.user._id) : null;
    const user = await User.findOne({ username: String(req.params.username).trim().toLowerCase() })
      .select('-passwordHash -email')
      .lean();
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const [posts, comments, answers, joinedCommunities] = await Promise.all([
      Post.find({ author: user._id, status: 'published' })
        .populate('author', 'name username bio avatarColor')
        .populate('community', 'name slug accentColor')
        .sort({ createdAt: -1 })
        .lean(),
      Comment.find({ author: user._id }).lean(),
      Answer.find({ author: user._id })
        .populate('question', 'title slug community')
        .sort({ createdAt: -1 })
        .lean(),
      Community.find({ members: user._id }).select('name slug accentColor members').lean(),
    ]);

    const postKarma = posts.reduce((acc, p) => acc + computeVoteMeta(p, null).score, 0);
    const commentKarma = comments.reduce((acc, c) => acc + computeVoteMeta(c, null).score, 0);
    const answerKarma = answers.reduce((acc, a) => acc + computeVoteMeta(a, null).score, 0);
    const acceptedCount = answers.filter((a) => a.isAccepted).length;

    const postIds = posts.map((p) => p._id);
    const [commentAgg, answerAgg] = await Promise.all([
      Comment.aggregate([{ $match: { post: { $in: postIds } } }, { $group: { _id: '$post', count: { $sum: 1 } } }]),
      Answer.aggregate([{ $match: { question: { $in: postIds } } }, { $group: { _id: '$question', count: { $sum: 1 } } }]),
    ]);
    const commentMap = new Map(commentAgg.map((c) => [String(c._id), c.count]));
    const answerMap = new Map(answerAgg.map((a) => [String(a._id), a.count]));

    res.json({
      profile: {
        ...user,
        karma: postKarma + commentKarma + answerKarma,
        counts: {
          articles: posts.filter((p) => !p.type || p.type === 'article').length,
          discussions: posts.filter((p) => p.type === 'discussion').length,
          questions: posts.filter((p) => p.type === 'question').length,
          answers: answers.length,
          acceptedAnswers: acceptedCount,
          comments: comments.length,
          communities: joinedCommunities.length,
        },
        communities: joinedCommunities.map((c) => ({
          _id: c._id,
          name: c.name,
          slug: c.slug,
          accentColor: c.accentColor,
          membersCount: (c.members || []).length,
        })),
      },
      posts: posts.map((p) => enrichPost(p, uid, commentMap, answerMap)),
      answers: answers.map((a) => ({
        ...enrichAnswer(a, uid),
        question: a.question,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
}
