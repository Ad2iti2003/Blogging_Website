import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'node:url';
import { User, Community, Post, Comment, Answer } from './models.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/inkwell_blog';

function slugify(title) {
  return String(title || 'post')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 70) || 'post';
}

function estimateReadTime(text) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

const DEFAULT_COMMUNITIES = [
  { name: 'Technology', slug: 'technology', description: 'Systems, tooling, engineering trends, and the craft of building software.', accentColor: '#0f766e' },
  { name: 'Web Dev', slug: 'web-dev', description: 'Frontend, backend, APIs, React, Node.js, and modern full-stack patterns.', accentColor: '#4338ca' },
  { name: 'AI & Data', slug: 'ai-data', description: 'Machine learning, databases, data engineering, and practical AI discussions.', accentColor: '#7c3aed' },
  { name: 'Design', slug: 'design', description: 'UI/UX, editorial typography, product clarity, and design critiques.', accentColor: '#be123c' },
  { name: 'Career', slug: 'career', description: 'Learning in public, interviews, portfolios, and engineering growth.', accentColor: '#b45309' },
  { name: 'Life', slug: 'life', description: 'Focus, habits, productivity, and thoughtful essays beyond the screen.', accentColor: '#1d4ed8' },
];

async function ensureUniqueSlug(base) {
  let slug = slugify(base);
  if (await Post.findOne({ slug })) {
    slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  }
  return slug;
}

export async function seedIfEmpty() {
  const hash = bcrypt.hashSync('blog1234', 10);

  let aditi = await User.findOne({ email: 'aditi@inkwell.dev' });
  if (!aditi) {
    aditi = await User.create({
      name: 'Aditi Kumari',
      username: 'aditik',
      email: 'aditi@inkwell.dev',
      passwordHash: hash,
      bio: 'Computer Science & Data Science student writing about full-stack engineering, AI, and GATE prep.',
      avatarColor: '#0f766e',
    });
  }

  let rohan = await User.findOne({ email: 'rohan@inkwell.dev' });
  if (!rohan) {
    rohan = await User.create({
      name: 'Rohan Mehta',
      username: 'rohanm',
      email: 'rohan@inkwell.dev',
      passwordHash: hash,
      bio: 'Frontend engineer passionate about clean typography, React performance, and minimalist product design.',
      avatarColor: '#4338ca',
    });
  }

  // 1. Ensure default communities exist
  const communityMap = new Map();
  for (const c of DEFAULT_COMMUNITIES) {
    let doc = await Community.findOne({ slug: c.slug });
    if (!doc) {
      doc = await Community.create({
        ...c,
        creator: aditi._id,
        members: [aditi._id, rohan._id],
      });
    }
    communityMap.set(c.name.toLowerCase(), doc);
    communityMap.set(c.slug.toLowerCase(), doc);
  }

  const pickCommunity = (name) =>
    communityMap.get(String(name || '').toLowerCase()) ||
    communityMap.get(slugify(name || '')) ||
    communityMap.get('technology');

  // 2. Seed baseline articles if database has no posts at all
  const totalPosts = await Post.countDocuments();
  let createdArticles = [];
  if (totalPosts === 0) {
    const samples = [
      {
        type: 'article',
        title: 'Understanding CRUD: The Backbone of Every Modern Web App',
        excerpt: 'From Medium to Instagram, almost every application comes down to Create, Read, Update, and Delete — here is how they map to React, Node.js, and MongoDB.',
        category: 'Web Dev',
        tags: ['crud', 'react', 'nodejs', 'mongodb'],
        coverImage: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
        author: aditi._id,
        upvotes: [aditi._id, rohan._id],
        likes: [rohan._id],
        content: `Every time you publish an article, edit a typo, scroll through a feed, or remove a draft, you are using **CRUD** — the four foundational operations of persistent software.

## 1. Create (POST)
When a writer hits **Publish**, the React frontend sends a JSON payload to \`POST /api/posts\`. Node.js validates the data, attaches the authenticated user's ID, and saves a brand-new document inside MongoDB.

## 2. Read (GET)
Opening the homepage calls \`GET /api/posts?sort=newest\`. MongoDB queries published posts ordered by \`createdAt: -1\` so the newest stories always appear at the top.

## 3. Update (PUT)
Only the original author should be able to edit a post. Before updating, the backend compares \`post.author\` against the JWT token's \`userId\`.

## 4. Delete (DELETE)
Deleting a post removes the article *and* cleans up its associated comments so no orphaned records remain in the database.

> Master CRUD once with React, Express, and MongoDB — and you can build dashboards, notes apps, e-commerce stores, and social platforms with confidence.`,
      },
      {
        type: 'article',
        title: 'Why Editorial Typography Makes People Actually Finish Reading',
        excerpt: 'Line length, contrast, whitespace, and a calm serif headline do more for reader retention than any flashy animation.',
        category: 'Design',
        tags: ['typography', 'ux', 'design'],
        coverImage: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1200&q=80',
        author: rohan._id,
        upvotes: [aditi._id, rohan._id],
        likes: [aditi._id, rohan._id],
        content: `Great blogging platforms like Medium feel effortless to read because they treat text as the primary interface — not a filler box crammed between sidebars.

## Keep Line Length Comfortable
Aim for **60–72 characters per line**. Once lines stretch across a wide monitor, the eye loses track of which line comes next when returning to the left margin.

## Pair Contrast With Warmth
Pure black on stark white can feel clinical. A deep charcoal ink (\`#1c1917\`) on a softly warm paper tone (\`#fcfbf8\`) invites longer reading sessions without fatigue.

## Let Whitespace Breathe
Generous vertical spacing between paragraphs, clear section headings, and subtle divider rules give the reader natural places to pause and absorb ideas.`,
      },
      {
        type: 'article',
        title: 'MongoDB Schema Design Patterns for Fast Feeds and Comments',
        excerpt: 'When should you embed data inside a document versus referencing another collection? Practical tips using a real blogging platform.',
        category: 'AI & Data',
        tags: ['mongodb', 'databases', 'mongoose'],
        coverImage: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80',
        author: aditi._id,
        upvotes: [rohan._id],
        likes: [rohan._id],
        content: `MongoDB shines when your data model reflects how your application actually *reads* data.

## Referencing Authors & Comments
In InkWell, each \`Post\` references its \`author\` via \`ObjectId\` so updating a user's display name or bio immediately reflects across every article they have ever written.

Comments live in their own \`Comment\` collection indexed on \`{ post: 1, createdAt: -1 }\` so active discussions can scale cleanly without hitting MongoDB's 16 MB document size limit.

## Smart Indexing
Adding a compound text index across \`title\`, \`excerpt\`, \`content\`, and \`tags\` makes topic search feel instant even as your archive grows into thousands of articles.`,
      },
      {
        type: 'article',
        title: 'Building Fast Vite + React Frontends Without Bloat',
        excerpt: 'Vite delivers instant HMR and lean production bundles. Here is a practical checklist for structuring your next React project.',
        category: 'Technology',
        tags: ['vite', 'react', 'frontend'],
        coverImage: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
        author: rohan._id,
        upvotes: [aditi._id],
        likes: [aditi._id],
        content: `Moving from heavy bundler setups to **Vite** transforms the developer loop: your server starts in milliseconds, and edits appear instantly in the browser without losing component state.

## Clean Folder Architecture
- \`src/lib/api.ts\` — single typed fetch wrapper that attaches JWT headers automatically
- \`src/components/\` — reusable cards, navbar, markdown renderer
- \`src/pages/\` — one focused file per route (\`Home\`, \`Reader\`, \`Editor\`, \`MyPosts\`, \`Auth\`)

Keep components small, predictable, and focused on clarity over clever abstractions.`,
      },
      {
        type: 'article',
        title: 'Writing in Public: The Fastest Way to Grow as an Engineer',
        excerpt: 'Documenting what you learn turns scattered notes into lasting intuition — and becomes the strongest portfolio you can share.',
        category: 'Career',
        tags: ['writing', 'career', 'learning'],
        coverImage: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80',
        author: aditi._id,
        upvotes: [],
        likes: [],
        content: `You don't need to be a principal engineer to publish helpful technical articles. Some of the most-read posts on the internet were written by someone who *just* figured out a confusing bug an hour ago.

## Start With What You Solved Today
- A tricky CSS alignment issue
- Explaining how JWT authentication flows end-to-end
- Comparing SQL joins with MongoDB lookups

Publishing short, honest notes every week builds technical clarity, attracts thoughtful peers, and creates a living record of your growth.`,
      },
    ];

    for (let i = 0; i < samples.length; i += 1) {
      const s = samples[i];
      const comm = pickCommunity(s.category);
      const doc = await Post.create({
        ...s,
        community: comm._id,
        slug: slugify(s.title),
        status: 'published',
        readTimeMinutes: estimateReadTime(s.content),
        createdAt: new Date(Date.now() - (i + 2) * 86400 * 1000),
      });
      createdArticles.push(doc);
    }

    await Comment.create([
      {
        post: createdArticles[0]._id,
        author: rohan._id,
        content: 'Super clear explanation! Seeing how each HTTP verb maps cleanly to React + MongoDB makes CRUD click immediately.',
        upvotes: [aditi._id],
      },
      {
        post: createdArticles[1]._id,
        author: aditi._id,
        content: 'Warm paper backgrounds really do help during long late-night study sessions.',
        upvotes: [rohan._id],
      },
    ]);
  }

  // 3. Backfill legacy posts lacking type, community, or upvotes
  const legacyPosts = await Post.find({
    $or: [{ type: { $exists: false } }, { type: null }, { community: null }, { community: { $exists: false } }],
  });
  for (const p of legacyPosts) {
    let changed = false;
    if (!p.type) {
      p.type = 'article';
      changed = true;
    }
    if (!p.community) {
      const comm = pickCommunity(p.category);
      p.community = comm._id;
      changed = true;
    }
    if ((!p.upvotes || p.upvotes.length === 0) && p.likes && p.likes.length > 0) {
      p.upvotes = [...p.likes];
      changed = true;
    }
    if (changed) await p.save();
  }

  // 4. Seed Reddit-style discussions if none exist
  const discussionCount = await Post.countDocuments({ type: 'discussion' });
  if (discussionCount === 0) {
    const discussions = [
      {
        title: 'Hot take: Most side projects fail from over-engineering before launch, not bad code',
        excerpt: 'Do you start with monoliths and ship fast, or set up microservices, Docker, and CI on day one?',
        category: 'Web Dev',
        tags: ['startups', 'architecture', 'debate'],
        author: rohan._id,
        upvotes: [aditi._id, rohan._id],
        content: `Every time I plan a weekend project, I lose half a day debating folder structure, state managers, and deployment pipelines before writing a single feature.

Lately I switched to a boring stack: **React + Express + MongoDB**, ship the MVP in 48 hours, and refactor *only* what actually hurts.

Where do you stand? Do clean abstractions upfront save time later, or is shipping ugly and iterating always better?`,
        createdAt: new Date(Date.now() - 10 * 3600 * 1000),
      },
      {
        title: 'What underrated VS Code extension or CLI tool saved you hours this year?',
        excerpt: 'Drop your favorite workflow upgrades — bonus points for tools most developers haven\'t heard of yet.',
        category: 'Technology',
        tags: ['tools', 'productivity', 'dx'],
        author: aditi._id,
        upvotes: [rohan._id],
        content: `We all know Prettier and ESLint. I'm curious about the *smaller* quality-of-life tools that quietly made coding way more fun in 2026.

For me, switching to \`node --watch\` instead of extra reloaders and keeping a clean scratchpad inside VS Code removed so much friction.`,
        createdAt: new Date(Date.now() - 28 * 3600 * 1000),
      },
      {
        title: 'Light paper theme vs. pure dark mode for long reading sessions?',
        excerpt: 'Which theme actually reduces eye strain for you when reading technical articles at night?',
        category: 'Design',
        tags: ['ui', 'themes', 'accessibility'],
        author: rohan._id,
        upvotes: [aditi._id],
        content: `I love dark mode in my code editor, yet for long-form articles I always come back to warm off-white paper backgrounds (\`#fcfbf8\`). Pure black with stark white text gives me halation after 10 minutes.

Team warm-light or team dark-mode?`,
        createdAt: new Date(Date.now() - 52 * 3600 * 1000),
      },
    ];

    const createdDiscussions = [];
    for (const d of discussions) {
      const comm = pickCommunity(d.category);
      const doc = await Post.create({
        type: 'discussion',
        title: d.title,
        slug: await ensureUniqueSlug(d.title),
        excerpt: d.excerpt,
        content: d.content,
        category: comm.name,
        community: comm._id,
        tags: d.tags,
        author: d.author,
        upvotes: d.upvotes,
        downvotes: [],
        status: 'published',
        readTimeMinutes: estimateReadTime(d.content),
        createdAt: d.createdAt,
      });
      createdDiscussions.push(doc);
    }

    // Seed threaded replies on the first discussion
    const root1 = await Comment.create({
      post: createdDiscussions[0]._id,
      author: aditi._id,
      content: '100% agree. My best projects started as one `index.js` file and a single React page. Once real users actually care, refactoring feels exciting instead of exhausting.',
      upvotes: [aditi._id, rohan._id],
    });
    const reply1 = await Comment.create({
      post: createdDiscussions[0]._id,
      author: rohan._id,
      parentComment: root1._id,
      content: 'Same here! I only split modules now when a file gets genuinely hard to scan — usually around 250–300 lines.',
      upvotes: [aditi._id],
    });
    await Comment.create({
      post: createdDiscussions[0]._id,
      author: aditi._id,
      parentComment: reply1._id,
      content: 'Exactly that threshold. Simple rules beat rigid architecture templates every time.',
      upvotes: [rohan._id],
    });
    await Comment.create({
      post: createdDiscussions[0]._id,
      author: rohan._id,
      content: 'The only thing I *always* set up early is `.env` handling and clean database indexes so scaling doesn\'t surprise me later.',
      upvotes: [aditi._id],
    });
    await Comment.create({
      post: createdDiscussions[1]._id,
      author: rohan._id,
      content: 'Error Lens! Seeing inline warnings right next to the line of code cut down my tab-switching immediately.',
      upvotes: [aditi._id],
    });
  }

  // 5. Seed Quora-style Q&A posts if none exist
  const questionCount = await Post.countDocuments({ type: 'question' });
  if (questionCount === 0) {
    const q1Comm = pickCommunity('Web Dev');
    const q1 = await Post.create({
      type: 'question',
      title: 'When should I choose MongoDB vs. PostgreSQL for a full-stack community app?',
      slug: await ensureUniqueSlug('When should I choose MongoDB vs PostgreSQL for a full-stack community app'),
      excerpt: 'We are building a hybrid blogging + Q&A + forum app with nested comments, votes, and user profiles. Which database fits better long-term?',
      content: `I know both databases well enough to ship an MVP, so I'm trying to think about **trade-offs a year from now**:

- Nested comment trees and flexible article blocks
- Voting & karma aggregation across posts, comments, and answers
- Strong relational integrity vs. fast document iteration

How do experienced engineers decide between Postgres and MongoDB for this kind of app?`,
      category: q1Comm.name,
      community: q1Comm._id,
      tags: ['mongodb', 'postgresql', 'system-design'],
      author: aditi._id,
      upvotes: [aditi._id, rohan._id],
      downvotes: [],
      status: 'published',
      readTimeMinutes: 1,
      createdAt: new Date(Date.now() - 6 * 3600 * 1000),
    });

    const a1 = await Answer.create({
      question: q1._id,
      author: rohan._id,
      content: `Honestly, **either works great** at moderate scale — the real question is which query patterns dominate your app.

## Choose MongoDB when:
- Your post bodies, metadata, and embedded configs evolve rapidly without strict migrations.
- You want natural JSON documents straight from API to UI (like React + Mongoose).
- Aggregation pipelines cover your feed counts and karma rollups cleanly.

## Choose PostgreSQL when:
- You rely heavily on strict multi-table transactions (like payments, moderation audits, or complex permissions).
- You want built-in recursive CTEs for deeply nested comment trees and rich SQL joins.

> Rule of thumb: Pick the one your team can debug at 2 AM with confidence. Add proper indexes early, and you won't hit a database wall until millions of rows.`,
      upvotes: [aditi._id, rohan._id],
      isAccepted: true,
    });
    q1.acceptedAnswer = a1._id;
    await q1.save();

    await Answer.create({
      question: q1._id,
      author: aditi._id,
      content: `Adding one practical tip: if you're using MongoDB for nested comments, store a flat array with \`parentComment\` references indexed on \`{ post: 1, createdAt: -1 }\` and build the tree in memory. That keeps writes O(1) and avoids giant nested document updates!`,
      upvotes: [rohan._id],
      isAccepted: false,
    });

    const q2Comm = pickCommunity('AI & Data');
    const q2 = await Post.create({
      type: 'question',
      title: 'How do Reddit-style "Hot" ranking algorithms actually balance votes and recency?',
      slug: await ensureUniqueSlug('How do Reddit style Hot ranking algorithms actually balance votes and recency'),
      excerpt: 'I want fresh posts to have a chance on the homepage without letting a zero-vote post bury an amazing article from yesterday.',
      content: `Sorting purely by **Top** leaves the same posts stuck at the top forever, while sorting purely by **Newest** buries great discussions too quickly.

What is the simplest formula to implement a fair **Hot** feed in Node.js or MongoDB?`,
      category: q2Comm.name,
      community: q2Comm._id,
      tags: ['algorithms', 'ranking', 'feeds'],
      author: rohan._id,
      upvotes: [aditi._id],
      downvotes: [],
      status: 'published',
      readTimeMinutes: 1,
      createdAt: new Date(Date.now() - 20 * 3600 * 1000),
    });

    await Answer.create({
      question: q2._id,
      author: aditi._id,
      content: `The classic **gravity decay** formula (inspired by Hacker News) is super easy and works well in practice:

\`hotScore = (score + 1) / Math.pow(ageInHours + 2, 1.5)\`

- Every extra upvote boosts the numerator.
- Adding \`+ 2\` hours prevents brand-new posts from dividing by zero.
- Raising age to \`1.5\` ensures yesterday's hits gently give room to today's rising threads.

You can also factor in comment/answer counts (e.g., \`+ comments * 0.5\`) so lively discussions surface naturally.`,
      upvotes: [rohan._id],
      isAccepted: false,
    });

    const q3Comm = pickCommunity('Career');
    await Post.create({
      type: 'question',
      title: 'What makes a student full-stack project stand out to hiring engineers in 2026?',
      slug: await ensureUniqueSlug('What makes a student full-stack project stand out to hiring engineers in 2026'),
      excerpt: 'Beyond standard CRUD to-do lists, which features or engineering details actually catch a reviewer\'s eye?',
      content: `When reviewing GitHub portfolios, hiring managers see dozens of clone apps.

If you're spending 3–4 weeks building one flagship platform, what signals *real* engineering maturity — data modeling, UX polish, auth security, tests, deployment, or writing about your trade-offs?`,
      category: q3Comm.name,
      community: q3Comm._id,
      tags: ['career', 'portfolio', 'interviews'],
      author: aditi._id,
      upvotes: [rohan._id],
      downvotes: [],
      status: 'published',
      readTimeMinutes: 1,
      createdAt: new Date(Date.now() - 3 * 3600 * 1000),
    });
  }

  console.log('[InkWell] Database ready (articles, communities, discussions, and Q&A verified).');
  return true;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  (async () => {
    await mongoose.connect(MONGODB_URI);
    await seedIfEmpty();
    await mongoose.disconnect();
  })();
}
