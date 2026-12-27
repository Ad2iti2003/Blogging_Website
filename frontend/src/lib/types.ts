export type PostType = 'article' | 'discussion' | 'question';

export interface User {
  _id: string;
  name: string;
  username: string;
  email?: string;
  bio?: string;
  avatarColor?: string;
  createdAt?: string;
}

export interface Community {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  accentColor: string;
  membersCount: number;
  postsCount?: number;
  questionsCount?: number;
  discussionsCount?: number;
  articlesCount?: number;
  isMember?: boolean;
  createdAt?: string;
}

export interface Post {
  _id: string;
  type: PostType;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  community?: Community | null;
  tags: string[];
  coverImage?: string;
  author: User;
  status: 'published' | 'draft';
  upvotesCount: number;
  downvotesCount: number;
  score: number;
  myVote: 1 | -1 | 0;
  likesCount: number;
  likedByMe: boolean;
  commentsCount: number;
  answersCount: number;
  acceptedAnswer?: string | null;
  hasAcceptedAnswer?: boolean;
  readTimeMinutes: number;
  views?: number;
  hotScore?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  _id: string;
  post: string;
  author: User;
  parentComment?: string | null;
  content: string;
  upvotesCount: number;
  downvotesCount: number;
  score: number;
  myVote: 1 | -1 | 0;
  createdAt: string;
  updatedAt?: string;
}

export interface Answer {
  _id: string;
  question: string | { _id: string; title: string; slug: string; community?: string };
  author: User;
  content: string;
  isAccepted: boolean;
  upvotesCount: number;
  downvotesCount: number;
  score: number;
  myVote: 1 | -1 | 0;
  createdAt: string;
  updatedAt?: string;
}

export interface UserProfile extends User {
  karma: number;
  counts: {
    articles: number;
    discussions: number;
    questions: number;
    answers: number;
    acceptedAnswers: number;
    comments: number;
    communities: number;
  };
  communities: Community[];
}

export const CATEGORIES = ['All', 'Technology', 'Web Dev', 'AI & Data', 'Design', 'Career', 'Life'];

export const ACCENT_COLORS = [
  '#0f766e',
  '#4338ca',
  '#7c3aed',
  '#be123c',
  '#b45309',
  '#1d4ed8',
  '#047857',
  '#334155',
];
