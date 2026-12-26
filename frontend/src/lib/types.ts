export interface User { _id: string; name: string; username: string; email: string; bio?: string; avatarColor?: string; }
export interface Post {
  _id: string; title: string; slug: string; excerpt: string; content: string; category: string;
  tags: string[]; coverImage?: string; author: User; status: 'published' | 'draft';
  likesCount: number; likedByMe: boolean; commentsCount: number; readTimeMinutes: number;
  createdAt: string; updatedAt: string;
}
export interface Comment { _id: string; post: string; author: User; content: string; createdAt: string; }
export const CATEGORIES = ['All', 'Technology', 'Web Dev', 'AI & Data', 'Design', 'Career', 'Life'];
