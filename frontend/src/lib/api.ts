const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function req<T>(path: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem('inkwell_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options?.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    let msg = `Error ${res.status}`;
    try {
      const data = await res.json();
      msg = data.error || msg;
    } catch {}
    throw new Error(msg);
  }
  return res.json();
}

export const api = {
  // Auth
  register: (payload: { name: string; email: string; password: string; bio?: string }) =>
    req<any>('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (email: string, password: string) =>
    req<any>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  me: () => req<any>('/auth/me'),

  // Communities (Reddit-style)
  getCommunities: () => req<any>('/communities'),
  getCommunity: (slug: string) => req<any>(`/communities/${slug}`),
  createCommunity: (payload: { name: string; description?: string; accentColor?: string }) =>
    req<any>('/communities', { method: 'POST', body: JSON.stringify(payload) }),
  toggleJoinCommunity: (slug: string) =>
    req<any>(`/communities/${slug}/join`, { method: 'POST' }),

  // Posts (Articles, Discussions, Questions)
  getPosts: (params?: {
    search?: string;
    category?: string;
    community?: string;
    type?: string;
    sort?: string;
    mine?: boolean;
    joinedOnly?: boolean;
    author?: string;
  }) => {
    const clean: Record<string, string> = {};
    if (params?.search) clean.search = params.search;
    if (params?.category && params.category !== 'All') clean.category = params.category;
    if (params?.community && params.community !== 'all') clean.community = params.community;
    if (params?.type && params.type !== 'all') clean.type = params.type;
    if (params?.sort) clean.sort = params.sort;
    if (params?.mine) clean.mine = 'true';
    if (params?.joinedOnly) clean.joinedOnly = 'true';
    if (params?.author) clean.author = params.author;
    const qs = new URLSearchParams(clean).toString();
    return req<any>(`/posts${qs ? `?${qs}` : ''}`);
  },
  getPost: (idOrSlug: string) => req<any>(`/posts/${idOrSlug}`),
  createPost: (payload: any) => req<any>('/posts', { method: 'POST', body: JSON.stringify(payload) }),
  updatePost: (id: string, payload: any) => req<any>(`/posts/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deletePost: (id: string) => req<any>(`/posts/${id}`, { method: 'DELETE' }),
  votePost: (id: string, value: 1 | -1) =>
    req<any>(`/posts/${id}/vote`, { method: 'POST', body: JSON.stringify({ value }) }),
  toggleLike: (id: string) => req<any>(`/posts/${id}/like`, { method: 'POST' }),

  // Threaded comments
  addComment: (postId: string, content: string, parentComment?: string | null) =>
    req<any>(`/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content, parentComment: parentComment || null }),
    }),
  voteComment: (commentId: string, value: 1 | -1) =>
    req<any>(`/comments/${commentId}/vote`, { method: 'POST', body: JSON.stringify({ value }) }),
  deleteComment: (commentId: string) => req<any>(`/comments/${commentId}`, { method: 'DELETE' }),

  // Quora-style Answers
  addAnswer: (questionId: string, content: string) =>
    req<any>(`/posts/${questionId}/answers`, { method: 'POST', body: JSON.stringify({ content }) }),
  updateAnswer: (answerId: string, content: string) =>
    req<any>(`/answers/${answerId}`, { method: 'PUT', body: JSON.stringify({ content }) }),
  deleteAnswer: (answerId: string) => req<any>(`/answers/${answerId}`, { method: 'DELETE' }),
  voteAnswer: (answerId: string, value: 1 | -1) =>
    req<any>(`/answers/${answerId}/vote`, { method: 'POST', body: JSON.stringify({ value }) }),
  acceptAnswer: (answerId: string) => req<any>(`/answers/${answerId}/accept`, { method: 'POST' }),

  // User Profiles & Karma
  getProfile: (username: string) => req<any>(`/users/${username}`),
};

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

export function timeAgo(iso: string): string {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(iso);
}

export const getInitials = (name?: string) =>
  name
    ? name
        .trim()
        .split(/\s+/)
        .map((p) => p[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'U';
