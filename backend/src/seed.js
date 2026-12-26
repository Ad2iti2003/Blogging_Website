import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'node:url';
import { User, Post, Comment } from './models.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/inkwell_blog';

function slugify(title) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 70);
}

function estimateReadTime(text) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export async function seedIfEmpty() {
  const count = await Post.countDocuments();
  if (count > 0) return false;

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

  const samples = [
    {
      title: 'Understanding CRUD: The Backbone of Every Modern Web App',
      excerpt: 'From Medium to Instagram, almost every application comes down to Create, Read, Update, and Delete — here is how they map to React, Node.js, and MongoDB.',
      category: 'Web Dev',
      tags: ['crud', 'react', 'nodejs', 'mongodb'],
      coverImage: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
      author: aditi._id,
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
      title: 'Why Editorial Typography Makes People Actually Finish Reading',
      excerpt: 'Line length, contrast, whitespace, and a calm serif headline do more for reader retention than any flashy animation.',
      category: 'Design',
      tags: ['typography', 'ux', 'design'],
      coverImage: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1200&q=80',
      author: rohan._id,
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
      title: 'MongoDB Schema Design Patterns for Fast Feeds and Comments',
      excerpt: 'When should you embed data inside a document versus referencing another collection? Practical tips using a real blogging platform.',
      category: 'AI & Data',
      tags: ['mongodb', 'databases', 'mongoose'],
      coverImage: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80',
      author: aditi._id,
      likes: [rohan._id],
      content: `MongoDB shines when your data model reflects how your application actually *reads* data.

## Referencing Authors & Comments
In InkWell, each \`Post\` references its \`author\` via \`ObjectId\` so updating a user's display name or bio immediately reflects across every article they have ever written.

Comments live in their own \`Comment\` collection indexed on \`{ post: 1, createdAt: -1 }\` so active discussions can scale cleanly without hitting MongoDB's 16 MB document size limit.

## Smart Indexing
Adding a compound text index across \`title\`, \`excerpt\`, \`content\`, and \`tags\` makes topic search feel instant even as your archive grows into thousands of articles.`,
    },
    {
      title: 'Building Fast Vite + React Frontends Without Bloat',
      excerpt: 'Vite delivers instant HMR and lean production bundles. Here is a practical checklist for structuring your next React project.',
      category: 'Technology',
      tags: ['vite', 'react', 'frontend'],
      coverImage: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
      author: rohan._id,
      likes: [aditi._id],
      content: `Moving from heavy bundler setups to **Vite** transforms the developer loop: your server starts in milliseconds, and edits appear instantly in the browser without losing component state.

## Clean Folder Architecture
- \`src/lib/api.ts\` — single typed fetch wrapper that attaches JWT headers automatically
- \`src/components/\` — reusable cards, navbar, markdown renderer
- \`src/pages/\` — one focused file per route (\`Home\`, \`Reader\`, \`Editor\`, \`MyPosts\`, \`Auth\`)

Keep components small, predictable, and focused on clarity over clever abstractions.`,
    },
    {
      title: 'Writing in Public: The Fastest Way to Grow as an Engineer',
      excerpt: 'Documenting what you learn turns scattered notes into lasting intuition — and becomes the strongest portfolio you can share.',
      category: 'Career',
      tags: ['writing', 'career', 'learning'],
      coverImage: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80',
      author: aditi._id,
      likes: [],
      content: `You don't need to be a principal engineer to publish helpful technical articles. Some of the most-read posts on the internet were written by someone who *just* figured out a confusing bug an hour ago.

## Start With What You Solved Today
- A tricky CSS alignment issue
- Explaining how JWT authentication flows end-to-end
- Comparing SQL joins with MongoDB lookups

Publishing short, honest notes every week builds technical clarity, attracts thoughtful peers, and creates a living record of your growth.`,
    },
  ];

  const createdPosts = [];
  for (let i = 0; i < samples.length; i += 1) {
    const s = samples[i];
    const doc = await Post.create({
      ...s,
      slug: slugify(s.title),
      status: 'published',
      readTimeMinutes: estimateReadTime(s.content),
      createdAt: new Date(Date.now() - i * 86400 * 1000 * 1.3),
    });
    createdPosts.push(doc);
  }

  await Comment.create([
    {
      post: createdPosts[0]._id,
      author: rohan._id,
      content: 'Super clear explanation! Seeing how each HTTP verb maps cleanly to React + MongoDB makes CRUD click immediately.',
    },
    {
      post: createdPosts[1]._id,
      author: aditi._id,
      content: 'Warm paper backgrounds really do help during long late-night study sessions.',
    },
  ]);

  console.log(`[InkWell] Seeded ${createdPosts.length} posts, 2 demo authors, and 2 comments.`);
  return true;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await mongoose.connect(MONGODB_URI);
  await seedIfEmpty();
  await mongoose.disconnect();
}
