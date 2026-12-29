import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from './middleware/auth.js';

const newId = () => crypto.randomBytes(12).toString('hex');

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
  const upSet = new Set((doc.upvotes || []).map(String));
  const downSet = new Set((doc.downvotes || []).map(String));
  let myVote = 0;
  if (uid) {
    if (upSet.has(uid)) myVote = 1;
    else if (downSet.has(uid)) myVote = -1;
  }
  const upvotesCount = upSet.size;
  const downvotesCount = downSet.size;
  const score = upvotesCount - downvotesCount;
  return { upvotesCount, downvotesCount, score, myVote, likesCount: score, likedByMe: myVote === 1 };
}

function applyVoteToggle(doc, userId, value) {
  const uid = String(userId);
  const wasUp = (doc.upvotes || []).includes(uid);
  const wasDown = (doc.downvotes || []).includes(uid);
  doc.upvotes = (doc.upvotes || []).filter((id) => id !== uid);
  doc.downvotes = (doc.downvotes || []).filter((id) => id !== uid);
  if (value === 1 && !wasUp) doc.upvotes.push(uid);
  else if (value === -1 && !wasDown) doc.downvotes.push(uid);
  return computeVoteMeta(doc, uid);
}

function computeHotScore(score, engagement, createdAt) {
  const ageHours = Math.max(0, (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60));
  return (score + engagement * 0.5 + 1) / Math.pow(ageHours + 2, 1.35);
}

function createSeedStore() {
  const now = Date.now();
  const hash = bcrypt.hashSync('blog1234', 10);

  const aditi = {
    _id: 'u_aditi',
    name: 'Aditi Kumari',
    username: 'aditik',
    email: 'aditi@inkwell.dev',
    passwordHash: hash,
    bio: 'Computer Science & Data Science student writing about full-stack engineering, AI, and GATE prep.',
    avatarColor: '#0f766e',
    createdAt: new Date(now - 20 * 86400 * 1000).toISOString(),
  };

  const rohan = {
    _id: 'u_rohan',
    name: 'Rohan Mehta',
    username: 'rohanm',
    email: 'rohan@inkwell.dev',
    passwordHash: hash,
    bio: 'Frontend engineer passionate about clean typography, React performance, and minimalist product design.',
    avatarColor: '#4338ca',
    createdAt: new Date(now - 18 * 86400 * 1000).toISOString(),
  };

  const users = [aditi, rohan];

  const communities = [
    { _id: 'c_tech', name: 'Technology', slug: 'technology', description: 'Systems, tooling, engineering trends, and the craft of building software.', accentColor: '#0f766e', creator: aditi._id, members: [aditi._id, rohan._id], createdAt: new Date(now - 15 * 86400 * 1000).toISOString() },
    { _id: 'c_webdev', name: 'Web Dev', slug: 'web-dev', description: 'Frontend, backend, APIs, React, Node.js, and modern full-stack patterns.', accentColor: '#4338ca', creator: aditi._id, members: [aditi._id, rohan._id], createdAt: new Date(now - 15 * 86400 * 1000).toISOString() },
    { _id: 'c_aidata', name: 'AI & Data', slug: 'ai-data', description: 'Machine learning, databases, data engineering, and practical AI discussions.', accentColor: '#7c3aed', creator: aditi._id, members: [aditi._id, rohan._id], createdAt: new Date(now - 15 * 86400 * 1000).toISOString() },
    { _id: 'c_design', name: 'Design', slug: 'design', description: 'UI/UX, editorial typography, product clarity, and design critiques.', accentColor: '#be123c', creator: aditi._id, members: [aditi._id, rohan._id], createdAt: new Date(now - 15 * 86400 * 1000).toISOString() },
    { _id: 'c_career', name: 'Career', slug: 'career', description: 'Learning in public, interviews, portfolios, and engineering growth.', accentColor: '#b45309', creator: aditi._id, members: [aditi._id, rohan._id], createdAt: new Date(now - 15 * 86400 * 1000).toISOString() },
    { _id: 'c_life', name: 'Life', slug: 'life', description: 'Focus, habits, productivity, and thoughtful essays beyond the screen.', accentColor: '#1d4ed8', creator: aditi._id, members: [aditi._id, rohan._id], createdAt: new Date(now - 15 * 86400 * 1000).toISOString() },
  ];

  const posts = [
    {
      _id: 'p_q1',
      type: 'question',
      title: 'When should I choose MongoDB vs. PostgreSQL for a full-stack community app?',
      slug: 'when-should-i-choose-mongodb-vs-postgresql-for-a-full-stack-community',
      excerpt: 'We are building a hybrid blogging + Q&A + forum app with nested comments, votes, and user profiles. Which database fits better long-term?',
      content: `I know both databases well enough to ship an MVP, so I'm trying to think about **trade-offs a year from now**:\n\n- Nested comment trees and flexible article blocks\n- Voting & karma aggregation across posts, comments, and answers\n- Strong relational integrity vs. fast document iteration\n\nHow do experienced engineers decide between Postgres and MongoDB for this kind of app?`,
      category: 'Web Dev',
      community: 'c_webdev',
      tags: ['mongodb', 'postgresql', 'system-design'],
      coverImage: '',
      author: aditi._id,
      status: 'published',
      upvotes: [aditi._id, rohan._id],
      downvotes: [],
      acceptedAnswer: 'a_1',
      readTimeMinutes: 1,
      views: 42,
      createdAt: new Date(now - 6 * 3600 * 1000).toISOString(),
      updatedAt: new Date(now - 6 * 3600 * 1000).toISOString(),
    },
    {
      _id: 'p_d1',
      type: 'discussion',
      title: 'Hot take: Most side projects fail from over-engineering before launch, not bad code',
      slug: 'hot-take-most-side-projects-fail-from-over-engineering-before-launch',
      excerpt: 'Do you start with monoliths and ship fast, or set up microservices, Docker, and CI on day one?',
      content: `Every time I plan a weekend project, I lose half a day debating folder structure, state managers, and deployment pipelines before writing a single feature.\n\nLately I switched to a boring stack: **React + Express**, ship the MVP in 48 hours, and refactor *only* what actually hurts.\n\nWhere do you stand? Do clean abstractions upfront save time later, or is shipping ugly and iterating always better?`,
      category: 'Web Dev',
      community: 'c_webdev',
      tags: ['startups', 'architecture', 'debate'],
      coverImage: '',
      author: rohan._id,
      status: 'published',
      upvotes: [aditi._id, rohan._id],
      downvotes: [],
      acceptedAnswer: null,
      readTimeMinutes: 1,
      views: 31,
      createdAt: new Date(now - 10 * 3600 * 1000).toISOString(),
      updatedAt: new Date(now - 10 * 3600 * 1000).toISOString(),
    },
    {
      _id: 'p_q2',
      type: 'question',
      title: 'How do Reddit-style "Hot" ranking algorithms actually balance votes and recency?',
      slug: 'how-do-reddit-style-hot-ranking-algorithms-actually-balance-votes',
      excerpt: 'I want fresh posts to have a chance on the homepage without letting a zero-vote post bury an amazing article from yesterday.',
      content: `Sorting purely by **Top** leaves the same posts stuck at the top forever, while sorting purely by **Newest** buries great discussions too quickly.\n\nWhat is the simplest formula to implement a fair **Hot** feed?`,
      category: 'AI & Data',
      community: 'c_aidata',
      tags: ['algorithms', 'ranking', 'feeds'],
      coverImage: '',
      author: rohan._id,
      status: 'published',
      upvotes: [aditi._id],
      downvotes: [],
      acceptedAnswer: null,
      readTimeMinutes: 1,
      views: 19,
      createdAt: new Date(now - 20 * 3600 * 1000).toISOString(),
      updatedAt: new Date(now - 20 * 3600 * 1000).toISOString(),
    },
    {
      _id: 'p_q3',
      type: 'question',
      title: 'What makes a student full-stack project stand out to hiring engineers in 2026?',
      slug: 'what-makes-a-student-full-stack-project-stand-out-in-2026',
      excerpt: "Beyond standard CRUD to-do lists, which features or engineering details actually catch a reviewer's eye?",
      content: `When reviewing GitHub portfolios, hiring managers see dozens of clone apps.\n\nIf you're spending 3–4 weeks building one flagship platform, what signals *real* engineering maturity — data modeling, UX polish, auth security, tests, deployment, or writing about your trade-offs?`,
      category: 'Career',
      community: 'c_career',
      tags: ['career', 'portfolio', 'interviews'],
      coverImage: '',
      author: aditi._id,
      status: 'published',
      upvotes: [rohan._id],
      downvotes: [],
      acceptedAnswer: null,
      readTimeMinutes: 1,
      views: 15,
      createdAt: new Date(now - 3 * 3600 * 1000).toISOString(),
      updatedAt: new Date(now - 3 * 3600 * 1000).toISOString(),
    },
    {
      _id: 'p_d2',
      type: 'discussion',
      title: "What underrated VS Code extension or CLI tool saved you hours this year?",
      slug: 'what-underrated-vs-code-extension-or-cli-tool-saved-you-hours',
      excerpt: "Drop your favorite workflow upgrades — bonus points for tools most developers haven't heard of yet.",
      content: `We all know Prettier and ESLint. I'm curious about the *smaller* quality-of-life tools that quietly made coding way more fun.\n\nFor me, switching to \`node --watch\` instead of extra reloaders removed so much friction.`,
      category: 'Technology',
      community: 'c_tech',
      tags: ['tools', 'productivity', 'dx'],
      coverImage: '',
      author: aditi._id,
      status: 'published',
      upvotes: [rohan._id],
      downvotes: [],
      acceptedAnswer: null,
      readTimeMinutes: 1,
      views: 24,
      createdAt: new Date(now - 28 * 3600 * 1000).toISOString(),
      updatedAt: new Date(now - 28 * 3600 * 1000).toISOString(),
    },
    {
      _id: 'p_a1',
      type: 'article',
      title: 'Understanding CRUD: The Backbone of Every Modern Web App',
      slug: 'understanding-crud-the-backbone-of-every-modern-web-app',
      excerpt: 'From Medium to Reddit, almost every application comes down to Create, Read, Update, and Delete — here is how they map cleanly to React and REST APIs.',
      content: `Every time you publish an article, edit a typo, scroll through a feed, or remove a draft, you are using **CRUD** — the four foundational operations of persistent software.\n\n## 1. Create (POST)\nWhen a writer hits **Publish**, the React frontend sends a JSON payload to \`POST /api/posts\`. The API validates the data, attaches the authenticated user's ID, and stores the new record.\n\n## 2. Read (GET)\nOpening the homepage calls \`GET /api/posts?sort=hot\`, ranking published content by score, engagement, and recency.\n\n## 3. Update (PUT)\nOnly the original author should be able to edit a post. Before updating, the backend compares \`post.author\` against the JWT token's \`userId\`.\n\n## 4. Delete (DELETE)\nDeleting a post removes the article *and* cleans up its associated comments and answers so no orphaned records remain.\n\n> Master CRUD once with React and Node.js — and you can build dashboards, notes apps, Q&A sites, and social platforms with confidence.`,
      category: 'Web Dev',
      community: 'c_webdev',
      tags: ['crud', 'react', 'nodejs', 'rest'],
      coverImage: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
      author: aditi._id,
      status: 'published',
      upvotes: [aditi._id, rohan._id],
      downvotes: [],
      acceptedAnswer: null,
      readTimeMinutes: 2,
      views: 58,
      createdAt: new Date(now - 2 * 86400 * 1000).toISOString(),
      updatedAt: new Date(now - 2 * 86400 * 1000).toISOString(),
    },
    {
      _id: 'p_a2',
      type: 'article',
      title: 'Why Editorial Typography Makes People Actually Finish Reading',
      slug: 'why-editorial-typography-makes-people-actually-finish-reading',
      excerpt: 'Line length, contrast, whitespace, and a calm serif headline do more for reader retention than any flashy animation.',
      content: `Great blogging platforms like Medium feel effortless to read because they treat text as the primary interface — not a filler box crammed between sidebars.\n\n## Keep Line Length Comfortable\nAim for **60–72 characters per line**. Once lines stretch across a wide monitor, the eye loses track of which line comes next when returning to the left margin.\n\n## Pair Contrast With Warmth\nPure black on stark white can feel clinical. A deep charcoal ink (\`#1c1917\`) on a softly warm paper tone (\`#fcfbf8\`) invites longer reading sessions without fatigue.\n\n## Let Whitespace Breathe\nGenerous vertical spacing between paragraphs, clear section headings, and subtle divider rules give the reader natural places to pause and absorb ideas.`,
      category: 'Design',
      community: 'c_design',
      tags: ['typography', 'ux', 'design'],
      coverImage: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1200&q=80',
      author: rohan._id,
      status: 'published',
      upvotes: [aditi._id, rohan._id],
      downvotes: [],
      acceptedAnswer: null,
      readTimeMinutes: 2,
      views: 49,
      createdAt: new Date(now - 3 * 86400 * 1000).toISOString(),
      updatedAt: new Date(now - 3 * 86400 * 1000).toISOString(),
    },
    {
      _id: 'p_a3',
      type: 'article',
      title: 'Building Fast Vite + React Frontends Without Bloat',
      slug: 'building-fast-vite-react-frontends-without-bloat',
      excerpt: 'Vite delivers instant HMR and lean production bundles. Here is a practical checklist for structuring your next React project.',
      content: `Moving from heavy bundler setups to **Vite** transforms the developer loop: your server starts in milliseconds, and edits appear instantly in the browser without losing component state.\n\n## Clean Folder Architecture\n- \`src/lib/api.ts\` — single typed fetch wrapper that attaches JWT headers automatically\n- \`src/components/\` — reusable cards, navbar, vote controls, threaded comments\n- \`src/pages/\` — one focused file per route (\`Home\`, \`Communities\`, \`Reader\`, \`Editor\`, \`Profile\`)\n\nKeep components small, predictable, and focused on clarity over clever abstractions.`,
      category: 'Technology',
      community: 'c_tech',
      tags: ['vite', 'react', 'frontend'],
      coverImage: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
      author: rohan._id,
      status: 'published',
      upvotes: [aditi._id],
      downvotes: [],
      acceptedAnswer: null,
      readTimeMinutes: 2,
      views: 37,
      createdAt: new Date(now - 4 * 86400 * 1000).toISOString(),
      updatedAt: new Date(now - 4 * 86400 * 1000).toISOString(),
    },
    {
      _id: 'p_a4',
      type: 'article',
      title: 'Writing in Public: The Fastest Way to Grow as an Engineer',
      slug: 'writing-in-public-the-fastest-way-to-grow-as-an-engineer',
      excerpt: 'Documenting what you learn turns scattered notes into lasting intuition — and becomes the strongest portfolio you can share.',
      content: `You don't need to be a principal engineer to publish helpful technical articles. Some of the most-read posts on the internet were written by someone who *just* figured out a confusing bug an hour ago.\n\n## Start With What You Solved Today\n- A tricky CSS alignment issue\n- Explaining how JWT authentication flows end-to-end\n- Comparing SQL joins with document lookups\n\nPublishing short, honest notes every week builds technical clarity, attracts thoughtful peers, and creates a living record of your growth.`,
      category: 'Career',
      community: 'c_career',
      tags: ['writing', 'career', 'learning'],
      coverImage: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80',
      author: aditi._id,
      status: 'published',
      upvotes: [rohan._id],
      downvotes: [],
      acceptedAnswer: null,
      readTimeMinutes: 2,
      views: 29,
      createdAt: new Date(now - 5 * 86400 * 1000).toISOString(),
      updatedAt: new Date(now - 5 * 86400 * 1000).toISOString(),
    },
    {
      _id: 'p_d3',
      type: 'discussion',
      title: 'Light paper theme vs. pure dark mode for long reading sessions?',
      slug: 'light-paper-theme-vs-pure-dark-mode-for-long-reading-sessions',
      excerpt: 'Which theme actually reduces eye strain for you when reading technical articles at night?',
      content: `I love dark mode in my code editor, yet for long-form articles I always come back to warm off-white paper backgrounds (\`#fcfbf8\`). Pure black with stark white text gives me halation after 10 minutes.\n\nTeam warm-light or team dark-mode?`,
      category: 'Design',
      community: 'c_design',
      tags: ['ui', 'themes', 'accessibility'],
      coverImage: '',
      author: rohan._id,
      status: 'published',
      upvotes: [aditi._id],
      downvotes: [],
      acceptedAnswer: null,
      readTimeMinutes: 1,
      views: 22,
      createdAt: new Date(now - 52 * 3600 * 1000).toISOString(),
      updatedAt: new Date(now - 52 * 3600 * 1000).toISOString(),
    },
  ];

  const comments = [
    { _id: 'cm_1', post: 'p_d1', author: aditi._id, parentComment: null, content: '100% agree. My best projects started as one `index.js` file and a single React page. Once real users actually care, refactoring feels exciting instead of exhausting.', upvotes: [aditi._id, rohan._id], downvotes: [], createdAt: new Date(now - 8 * 3600 * 1000).toISOString() },
    { _id: 'cm_2', post: 'p_d1', author: rohan._id, parentComment: 'cm_1', content: 'Same here! I only split modules now when a file gets genuinely hard to scan — usually around 250–300 lines.', upvotes: [aditi._id], downvotes: [], createdAt: new Date(now - 7 * 3600 * 1000).toISOString() },
    { _id: 'cm_3', post: 'p_d1', author: aditi._id, parentComment: 'cm_2', content: 'Exactly that threshold. Simple rules beat rigid architecture templates every time.', upvotes: [rohan._id], downvotes: [], createdAt: new Date(now - 6 * 3600 * 1000).toISOString() },
    { _id: 'cm_4', post: 'p_d1', author: rohan._id, parentComment: null, content: 'The only thing I *always* set up early is `.env` handling and clean `.gitignore` rules so secrets never leak!', upvotes: [aditi._id], downvotes: [], createdAt: new Date(now - 5 * 3600 * 1000).toISOString() },
    { _id: 'cm_5', post: 'p_d2', author: rohan._id, parentComment: null, content: 'Error Lens! Seeing inline warnings right next to the line of code cut down my tab-switching immediately.', upvotes: [aditi._id], downvotes: [], createdAt: new Date(now - 15 * 3600 * 1000).toISOString() },
    { _id: 'cm_6', post: 'p_a1', author: rohan._id, parentComment: null, content: 'Super clear explanation! Seeing how each HTTP verb maps cleanly to React makes CRUD click immediately.', upvotes: [aditi._id], downvotes: [], createdAt: new Date(now - 36 * 3600 * 1000).toISOString() },
    { _id: 'cm_7', post: 'p_a2', author: aditi._id, parentComment: null, content: 'Warm paper backgrounds really do help during long late-night study sessions.', upvotes: [rohan._id], downvotes: [], createdAt: new Date(now - 40 * 3600 * 1000).toISOString() },
  ];

  const answers = [
    {
      _id: 'a_1',
      question: 'p_q1',
      author: rohan._id,
      content: `Honestly, **either works great** at moderate scale — the real question is which query patterns dominate your app.\n\n## Choose MongoDB when:\n- Your post bodies, metadata, and configs evolve rapidly without strict migrations.\n- You want natural JSON documents straight from API to UI.\n\n## Choose PostgreSQL when:\n- You rely heavily on strict multi-table transactions (like payments or audit logs).\n- You want built-in recursive CTEs for deeply nested comment trees and rich SQL joins.\n\n> Rule of thumb: Pick the one your team can debug at 2 AM with confidence.`,
      upvotes: [aditi._id, rohan._id],
      downvotes: [],
      isAccepted: true,
      createdAt: new Date(now - 5 * 3600 * 1000).toISOString(),
    },
    {
      _id: 'a_2',
      question: 'p_q1',
      author: aditi._id,
      content: `Adding one practical tip: for nested comments, store a flat array with \`parentComment\` references and build the tree in memory. That keeps writes O(1) and avoids giant nested updates!`,
      upvotes: [rohan._id],
      downvotes: [],
      isAccepted: false,
      createdAt: new Date(now - 4 * 3600 * 1000).toISOString(),
    },
    {
      _id: 'a_3',
      question: 'p_q2',
      author: aditi._id,
      content: `The classic **gravity decay** formula is super easy and works well in practice:\n\n\`hotScore = (score + engagement * 0.5 + 1) / Math.pow(ageInHours + 2, 1.35)\`\n\n- Every extra upvote boosts the numerator.\n- Adding \`+ 2\` hours prevents brand-new posts from dividing by zero.\n- Raising age to \`1.35\` gently decays older hits so rising threads appear naturally.`,
      upvotes: [rohan._id],
      downvotes: [],
      isAccepted: false,
      createdAt: new Date(now - 12 * 3600 * 1000).toISOString(),
    },
  ];

  return { users, communities, posts, comments, answers };
}

export function attachMemoryRoutes(app) {
  const db = createSeedStore();

  const publicUser = (u) =>
    u ? { _id: u._id, name: u.name, username: u.username, bio: u.bio, avatarColor: u.avatarColor } : null;

  const findUserById = (id) => db.users.find((u) => u._id === id) || null;
  const findCommunity = (input) => {
    if (!input) return null;
    const s = String(input).trim().toLowerCase();
    return db.communities.find((c) => c._id === s || c.slug === s || c.slug === slugify(s, 48)) || null;
  };

  const getUserFromReq = (req) => {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) return null;
    try {
      const payload = jwt.verify(header.slice(7), JWT_SECRET);
      return findUserById(payload.userId);
    } catch {
      return null;
    }
  };

  const requireAuth = (req, res, next) => {
    const u = getUserFromReq(req);
    if (!u) return res.status(401).json({ error: 'Please sign in to perform this action.' });
    req.user = { _id: u._id, name: u.name, username: u.username, email: u.email, bio: u.bio, avatarColor: u.avatarColor };
    next();
  };

  const optionalAuth = (req, _res, next) => {
    const u = getUserFromReq(req);
    req.user = u ? { _id: u._id, name: u.name, username: u.username, email: u.email, bio: u.bio, avatarColor: u.avatarColor } : null;
    next();
  };

  const enrichPost = (p, uid, includeCommunityDetails = false) => {
    const vote = computeVoteMeta(p, uid);
    const comm = p.community ? db.communities.find((c) => c._id === p.community) : null;
    const commentsCount = db.comments.filter((c) => c.post === p._id).length;
    const answersCount = db.answers.filter((a) => a.question === p._id).length;
    const engagement = commentsCount + answersCount * 1.5;
    return {
      ...p,
      author: publicUser(findUserById(p.author)),
      community: comm
        ? includeCommunityDetails
          ? {
              _id: comm._id,
              name: comm.name,
              slug: comm.slug,
              accentColor: comm.accentColor,
              description: comm.description,
              membersCount: comm.members.length,
              isMember: uid ? comm.members.includes(uid) : false,
            }
          : { _id: comm._id, name: comm.name, slug: comm.slug, accentColor: comm.accentColor }
        : null,
      hasAcceptedAnswer: Boolean(p.acceptedAnswer),
      commentsCount,
      answersCount,
      hotScore: computeHotScore(vote.score, engagement, p.createdAt),
      ...vote,
    };
  };

  const enrichComment = (c, uid) => ({
    ...c,
    author: publicUser(findUserById(c.author)),
    ...computeVoteMeta(c, uid),
  });

  const enrichAnswer = (a, uid) => ({
    ...a,
    author: publicUser(findUserById(a.author)),
    ...computeVoteMeta(a, uid),
  });

  // Health
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'InkWell Hybrid API',
      database: 'temporary-in-memory',
      storage: 'memory',
      counts: {
        users: db.users.length,
        communities: db.communities.length,
        posts: db.posts.length,
        comments: db.comments.length,
        answers: db.answers.length,
      },
    });
  });

  // Auth
  app.post('/api/auth/register', async (req, res) => {
    const { name, email, password, bio } = req.body || {};
    if (!name || !email || !password) return res.status(400).json({ error: 'Name, email, and password are required.' });
    if (String(password).length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    const cleanEmail = String(email).trim().toLowerCase();
    if (db.users.some((u) => u.email === cleanEmail)) return res.status(409).json({ error: 'An account with this email already exists.' });
    const base = String(name).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'writer';
    let username = base;
    let suffix = 1;
    while (db.users.some((u) => u.username === username)) { username = `${base}${suffix}`; suffix += 1; }
    const colors = ['#0f766e', '#4338ca', '#b45309', '#be123c', '#1d4ed8', '#334155'];
    const user = {
      _id: newId(),
      name: String(name).trim(),
      username,
      email: cleanEmail,
      passwordHash: await bcrypt.hash(String(password), 10),
      bio: bio ? String(bio).trim() : 'Writer, thinker & contributor on InkWell.',
      avatarColor: colors[Math.floor(Math.random() * colors.length)],
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user: { _id: user._id, name: user.name, username: user.username, email: user.email, bio: user.bio, avatarColor: user.avatarColor } });
  });

  app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body || {};
    const user = db.users.find((u) => u.email === String(email || '').trim().toLowerCase());
    if (!user || !(await bcrypt.compare(String(password || ''), user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { _id: user._id, name: user.name, username: user.username, email: user.email, bio: user.bio, avatarColor: user.avatarColor } });
  });

  app.get('/api/auth/me', requireAuth, (req, res) => res.json({ user: req.user }));

  // Communities
  app.get('/api/communities', optionalAuth, (req, res) => {
    const uid = req.user ? req.user._id : null;
    const list = db.communities
      .map((c) => ({
        _id: c._id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        accentColor: c.accentColor,
        membersCount: c.members.length,
        postsCount: db.posts.filter((p) => p.status === 'published' && p.community === c._id).length,
        isMember: uid ? c.members.includes(uid) : false,
        createdAt: c.createdAt,
      }))
      .sort((a, b) => b.postsCount - a.postsCount || b.membersCount - a.membersCount || a.name.localeCompare(b.name));
    res.json({ communities: list });
  });

  app.get('/api/communities/:slug', optionalAuth, (req, res) => {
    const uid = req.user ? req.user._id : null;
    const c = findCommunity(req.params.slug);
    if (!c) return res.status(404).json({ error: 'Community not found.' });
    const commPosts = db.posts.filter((p) => p.status === 'published' && p.community === c._id);
    res.json({
      community: {
        _id: c._id,
        name: c.name,
        slug: c.slug,
        description: c.description,
        accentColor: c.accentColor,
        membersCount: c.members.length,
        postsCount: commPosts.length,
        questionsCount: commPosts.filter((p) => p.type === 'question').length,
        discussionsCount: commPosts.filter((p) => p.type === 'discussion').length,
        articlesCount: commPosts.filter((p) => !p.type || p.type === 'article').length,
        isMember: uid ? c.members.includes(uid) : false,
        createdAt: c.createdAt,
      },
    });
  });

  app.post('/api/communities', requireAuth, (req, res) => {
    const { name, description = '', accentColor = '#0f766e' } = req.body || {};
    if (!name || String(name).trim().length < 2) return res.status(400).json({ error: 'Community name must be at least 2 characters.' });
    const cleanName = String(name).trim().slice(0, 48);
    const slug = slugify(cleanName, 48);
    if (db.communities.some((c) => c.slug === slug)) return res.status(409).json({ error: `Community c/${slug} already exists.` });
    const created = { _id: newId(), name: cleanName, slug, description: String(description || '').trim().slice(0, 400), accentColor: String(accentColor || '#0f766e'), creator: req.user._id, members: [req.user._id], createdAt: new Date().toISOString() };
    db.communities.push(created);
    res.status(201).json({ community: { ...created, membersCount: 1, postsCount: 0, isMember: true } });
  });

  app.post('/api/communities/:slug/join', requireAuth, (req, res) => {
    const c = findCommunity(req.params.slug);
    if (!c) return res.status(404).json({ error: 'Community not found.' });
    const isMember = c.members.includes(req.user._id);
    c.members = isMember ? c.members.filter((m) => m !== req.user._id) : [...c.members, req.user._id];
    res.json({ isMember: !isMember, membersCount: c.members.length });
  });

  // Posts
  app.get('/api/posts', optionalAuth, (req, res) => {
    const { search, category, community, type = 'all', sort = 'hot', mine, joinedOnly, author } = req.query;
    const uid = req.user ? req.user._id : null;
    let list = [...db.posts];

    if (mine === 'true') {
      if (!req.user) return res.status(401).json({ error: 'Sign in required.' });
      list = list.filter((p) => p.author === req.user._id);
    } else {
      list = list.filter((p) => p.status === 'published');
    }

    if (author && String(author).trim()) {
      const target = db.users.find((u) => u.username === String(author).trim().toLowerCase());
      if (!target) return res.json({ posts: [] });
      list = list.filter((p) => p.author === target._id);
    }

    if (type && type !== 'all') {
      if (type === 'article') list = list.filter((p) => !p.type || p.type === 'article');
      else if (['discussion', 'question'].includes(String(type))) list = list.filter((p) => p.type === String(type));
    }

    if (community && String(community).trim() && community !== 'all') {
      const comm = findCommunity(community);
      if (!comm) return res.json({ posts: [] });
      list = list.filter((p) => p.community === comm._id);
    } else if (joinedOnly === 'true') {
      if (!req.user) return res.status(401).json({ error: 'Sign in required.' });
      const joinedIds = new Set(db.communities.filter((c) => c.members.includes(req.user._id)).map((c) => c._id));
      list = list.filter((p) => joinedIds.has(p.community));
    } else if (category && category !== 'All') {
      list = list.filter((p) => p.category === String(category));
    }

    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          (p.excerpt || '').toLowerCase().includes(q) ||
          (p.content || '').toLowerCase().includes(q) ||
          (p.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    }

    let enriched = list.map((p) => enrichPost(p, uid));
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
  });

  app.get('/api/posts/:idOrSlug', optionalAuth, (req, res) => {
    const uid = req.user ? req.user._id : null;
    const p = db.posts.find((x) => x._id === req.params.idOrSlug || x.slug === req.params.idOrSlug);
    if (!p) return res.status(404).json({ error: 'Post not found.' });
    if (p.status === 'draft' && (!uid || p.author !== uid)) return res.status(403).json({ error: 'This draft is private.' });
    p.views = (p.views || 0) + 1;
    const comments = db.comments.filter((c) => c.post === p._id).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)).map((c) => enrichComment(c, uid));
    const answers = db.answers.filter((a) => a.question === p._id).map((a) => enrichAnswer(a, uid)).sort((a, b) => (b.isAccepted ? 1 : 0) - (a.isAccepted ? 1 : 0) || b.score - a.score || new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ post: enrichPost(p, uid, true), comments, answers });
  });

  app.post('/api/posts', requireAuth, (req, res) => {
    const { type = 'article', title, excerpt, content = '', category = 'Technology', community, tags = [], coverImage = '', status = 'published' } = req.body || {};
    const cleanType = ['article', 'discussion', 'question'].includes(type) ? type : 'article';
    if (!title || !String(title).trim()) return res.status(400).json({ error: 'Title is required.' });
    if (cleanType === 'article' && !String(content).trim()) return res.status(400).json({ error: 'Articles require body content.' });
    const comm = findCommunity(community || category) || db.communities[0];
    let slug = slugify(title);
    if (db.posts.some((p) => p.slug === slug)) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    const stripped = String(content || '').replace(/[#*`>]/g, '').trim();
    const cleanExcerpt = excerpt && String(excerpt).trim() ? String(excerpt).trim() : stripped ? stripped.slice(0, 165) + (stripped.length > 165 ? '...' : '') : '';
    const cleanTags = (Array.isArray(tags) ? tags : String(tags).split(',')).map((t) => String(t).trim().toLowerCase().replace(/^#/, '')).filter(Boolean).slice(0, 6);
    const created = {
      _id: newId(),
      type: cleanType,
      title: String(title).trim(),
      slug,
      excerpt: cleanExcerpt,
      content: String(content || ''),
      category: comm.name,
      community: comm._id,
      tags: cleanTags,
      coverImage: String(coverImage || '').trim(),
      author: req.user._id,
      upvotes: [req.user._id],
      downvotes: [],
      acceptedAnswer: null,
      status: status === 'draft' ? 'draft' : 'published',
      readTimeMinutes: estimateReadTime(content || title),
      views: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    db.posts.push(created);
    res.status(201).json({ post: enrichPost(created, req.user._id) });
  });

  app.put('/api/posts/:id', requireAuth, (req, res) => {
    const p = db.posts.find((x) => x._id === req.params.id);
    if (!p) return res.status(404).json({ error: 'Post not found.' });
    if (p.author !== req.user._id) return res.status(403).json({ error: 'Only the author can edit.' });
    const { type, title, excerpt, content, category, community, tags, coverImage, status } = req.body || {};
    if (type && ['article', 'discussion', 'question'].includes(type)) p.type = type;
    if (title !== undefined) p.title = String(title).trim();
    if (excerpt !== undefined) p.excerpt = String(excerpt).trim();
    if (content !== undefined) { p.content = String(content); p.readTimeMinutes = estimateReadTime(p.content || p.title); }
    if (community !== undefined || category !== undefined) {
      const comm = findCommunity(community || category);
      if (comm) { p.community = comm._id; p.category = comm.name; }
    }
    if (coverImage !== undefined) p.coverImage = String(coverImage).trim();
    if (status === 'published' || status === 'draft') p.status = status;
    if (tags !== undefined) p.tags = (Array.isArray(tags) ? tags : String(tags).split(',')).map((t) => String(t).trim().toLowerCase().replace(/^#/, '')).filter(Boolean).slice(0, 6);
    p.updatedAt = new Date().toISOString();
    res.json({ post: enrichPost(p, req.user._id) });
  });

  app.delete('/api/posts/:id', requireAuth, (req, res) => {
    const idx = db.posts.findIndex((x) => x._id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Post not found.' });
    if (db.posts[idx].author !== req.user._id) return res.status(403).json({ error: 'Only the author can delete.' });
    const id = db.posts[idx]._id;
    db.posts.splice(idx, 1);
    db.comments = db.comments.filter((c) => c.post !== id);
    db.answers = db.answers.filter((a) => a.question !== id);
    res.json({ deleted: true });
  });

  app.post('/api/posts/:id/vote', requireAuth, (req, res) => {
    const value = Number(req.body?.value);
    if (value !== 1 && value !== -1) return res.status(400).json({ error: 'Vote value must be 1 or -1.' });
    const p = db.posts.find((x) => x._id === req.params.id);
    if (!p) return res.status(404).json({ error: 'Post not found.' });
    res.json(applyVoteToggle(p, req.user._id, value));
  });

  app.post('/api/posts/:id/like', requireAuth, (req, res) => {
    const p = db.posts.find((x) => x._id === req.params.id);
    if (!p) return res.status(404).json({ error: 'Post not found.' });
    res.json(applyVoteToggle(p, req.user._id, 1));
  });

  // Comments
  app.get('/api/posts/:id/comments', optionalAuth, (req, res) => {
    const uid = req.user ? req.user._id : null;
    res.json({ comments: db.comments.filter((c) => c.post === req.params.id).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)).map((c) => enrichComment(c, uid)) });
  });

  app.post('/api/posts/:id/comments', requireAuth, (req, res) => {
    const { content, parentComment = null } = req.body || {};
    if (!content || !String(content).trim()) return res.status(400).json({ error: 'Comment cannot be empty.' });
    const p = db.posts.find((x) => x._id === req.params.id);
    if (!p) return res.status(404).json({ error: 'Post not found.' });
    if (parentComment && !db.comments.some((c) => c._id === parentComment && c.post === p._id)) {
      return res.status(404).json({ error: 'Parent comment not found.' });
    }
    const created = { _id: newId(), post: p._id, author: req.user._id, parentComment: parentComment || null, content: String(content).trim(), upvotes: [req.user._id], downvotes: [], createdAt: new Date().toISOString() };
    db.comments.push(created);
    res.status(201).json({ comment: enrichComment(created, req.user._id) });
  });

  app.post('/api/comments/:id/vote', requireAuth, (req, res) => {
    const value = Number(req.body?.value);
    if (value !== 1 && value !== -1) return res.status(400).json({ error: 'Vote value must be 1 or -1.' });
    const c = db.comments.find((x) => x._id === req.params.id);
    if (!c) return res.status(404).json({ error: 'Comment not found.' });
    res.json(applyVoteToggle(c, req.user._id, value));
  });

  app.delete('/api/comments/:id', requireAuth, (req, res) => {
    const target = db.comments.find((x) => x._id === req.params.id);
    if (!target) return res.status(404).json({ error: 'Comment not found.' });
    if (target.author !== req.user._id) return res.status(403).json({ error: 'Only the author can delete.' });
    const toDelete = new Set([target._id]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const c of db.comments) {
        if (c.parentComment && toDelete.has(c.parentComment) && !toDelete.has(c._id)) {
          toDelete.add(c._id);
          changed = true;
        }
      }
    }
    db.comments = db.comments.filter((c) => !toDelete.has(c._id));
    res.json({ deleted: true, deletedIds: Array.from(toDelete) });
  });

  // Answers
  app.get('/api/posts/:id/answers', optionalAuth, (req, res) => {
    const uid = req.user ? req.user._id : null;
    const answers = db.answers.filter((a) => a.question === req.params.id).map((a) => enrichAnswer(a, uid)).sort((a, b) => (b.isAccepted ? 1 : 0) - (a.isAccepted ? 1 : 0) || b.score - a.score || new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ answers });
  });

  app.post('/api/posts/:id/answers', requireAuth, (req, res) => {
    const { content } = req.body || {};
    if (!content || !String(content).trim()) return res.status(400).json({ error: 'Answer cannot be empty.' });
    const q = db.posts.find((x) => x._id === req.params.id);
    if (!q) return res.status(404).json({ error: 'Question not found.' });
    if (q.type !== 'question') return res.status(400).json({ error: 'Answers can only be added to questions.' });
    const created = { _id: newId(), question: q._id, author: req.user._id, content: String(content).trim(), upvotes: [req.user._id], downvotes: [], isAccepted: false, createdAt: new Date().toISOString() };
    db.answers.push(created);
    res.status(201).json({ answer: enrichAnswer(created, req.user._id) });
  });

  app.put('/api/answers/:id', requireAuth, (req, res) => {
    const { content } = req.body || {};
    if (!content || !String(content).trim()) return res.status(400).json({ error: 'Answer cannot be empty.' });
    const a = db.answers.find((x) => x._id === req.params.id);
    if (!a) return res.status(404).json({ error: 'Answer not found.' });
    if (a.author !== req.user._id) return res.status(403).json({ error: 'Only the author can edit this answer.' });
    a.content = String(content).trim();
    a.updatedAt = new Date().toISOString();
    res.json({ answer: enrichAnswer(a, req.user._id) });
  });

  app.delete('/api/answers/:id', requireAuth, (req, res) => {
    const idx = db.answers.findIndex((x) => x._id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Answer not found.' });
    const a = db.answers[idx];
    if (a.author !== req.user._id) return res.status(403).json({ error: 'Only the author can delete this answer.' });
    if (a.isAccepted) {
      const q = db.posts.find((x) => x._id === a.question);
      if (q && q.acceptedAnswer === a._id) q.acceptedAnswer = null;
    }
    db.answers.splice(idx, 1);
    res.json({ deleted: true });
  });

  app.post('/api/answers/:id/vote', requireAuth, (req, res) => {
    const value = Number(req.body?.value);
    if (value !== 1 && value !== -1) return res.status(400).json({ error: 'Vote value must be 1 or -1.' });
    const a = db.answers.find((x) => x._id === req.params.id);
    if (!a) return res.status(404).json({ error: 'Answer not found.' });
    res.json(applyVoteToggle(a, req.user._id, value));
  });

  app.post('/api/answers/:id/accept', requireAuth, (req, res) => {
    const a = db.answers.find((x) => x._id === req.params.id);
    if (!a) return res.status(404).json({ error: 'Answer not found.' });
    const q = db.posts.find((x) => x._id === a.question);
    if (!q) return res.status(404).json({ error: 'Question not found.' });
    if (q.author !== req.user._id) return res.status(403).json({ error: 'Only the question author can accept an answer.' });
    const willAccept = !a.isAccepted;
    db.answers.filter((x) => x.question === q._id).forEach((x) => { x.isAccepted = false; });
    a.isAccepted = willAccept;
    q.acceptedAnswer = willAccept ? a._id : null;
    res.json({ isAccepted: willAccept, acceptedAnswerId: willAccept ? a._id : null });
  });

  // Profile & Karma
  app.get('/api/users/:username', optionalAuth, (req, res) => {
    const uid = req.user ? req.user._id : null;
    const u = db.users.find((x) => x.username === String(req.params.username).trim().toLowerCase());
    if (!u) return res.status(404).json({ error: 'User not found.' });
    const userPosts = db.posts.filter((p) => p.author === u._id && p.status === 'published').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const userComments = db.comments.filter((c) => c.author === u._id);
    const userAnswers = db.answers.filter((a) => a.author === u._id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const joinedCommunities = db.communities.filter((c) => c.members.includes(u._id));

    const karma =
      userPosts.reduce((acc, p) => acc + computeVoteMeta(p, null).score, 0) +
      userComments.reduce((acc, c) => acc + computeVoteMeta(c, null).score, 0) +
      userAnswers.reduce((acc, a) => acc + computeVoteMeta(a, null).score, 0);

    res.json({
      profile: {
        ...publicUser(u),
        createdAt: u.createdAt,
        karma,
        counts: {
          articles: userPosts.filter((p) => !p.type || p.type === 'article').length,
          discussions: userPosts.filter((p) => p.type === 'discussion').length,
          questions: userPosts.filter((p) => p.type === 'question').length,
          answers: userAnswers.length,
          acceptedAnswers: userAnswers.filter((a) => a.isAccepted).length,
          comments: userComments.length,
          communities: joinedCommunities.length,
        },
        communities: joinedCommunities.map((c) => ({ _id: c._id, name: c.name, slug: c.slug, accentColor: c.accentColor, membersCount: c.members.length })),
      },
      posts: userPosts.map((p) => enrichPost(p, uid)),
      answers: userAnswers.map((a) => {
        const q = db.posts.find((x) => x._id === a.question);
        return { ...enrichAnswer(a, uid), question: q ? { _id: q._id, title: q.title, slug: q.slug, community: q.community } : null };
      }),
    });
  });
}
