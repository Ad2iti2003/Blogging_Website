const API_BASE = 'http://localhost:5000/api';
async function req<T>(path: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem('inkwell_token');
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...((options?.headers as Record<string, string>) || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    let msg = `Error ${res.status}`;
    try { const data = await res.json(); msg = data.error || msg; } catch {}
    throw new Error(msg);
  }
  return res.json();
}
export const api = {
  register: (payload: { name: string; email: string; password: string; bio?: string }) => req<any>('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (email: string, password: string) => req<any>('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  me: () => req<any>('/auth/me'),
  getPosts: (params?: { search?: string; category?: string; sort?: string; mine?: boolean }) => {
    const clean: Record<string, string> = {};
    if (params?.search) clean.search = params.search;
    if (params?.category && params.category !== 'All') clean.category = params.category;
    if (params?.sort) clean.sort = params.sort;
    if (params?.mine) clean.mine = 'true';
    const qs = new URLSearchParams(clean).toString();
    return req<any>(`/posts${qs ? `?${qs}` : ''}`);
  },
  getPost: (idOrSlug: string) => req<any>(`/posts/${idOrSlug}`),
  createPost: (payload: any) => req<any>('/posts', { method: 'POST', body: JSON.stringify(payload) }),
  updatePost: (id: string, payload: any) => req<any>(`/posts/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deletePost: (id: string) => req<any>(`/posts/${id}`, { method: 'DELETE' }),
  toggleLike: (id: string) => req<any>(`/posts/${id}/like`, { method: 'POST' }),
  addComment: (postId: string, content: string) => req<any>(`/posts/${postId}/comments`, { method: 'POST', body: JSON.stringify({ content }) }),
  deleteComment: (commentId: string) => req<any>(`/comments/${commentId}`, { method: 'DELETE' }),
};
export const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
export const getInitials = (name?: string) => (name ? name.trim().split(/\s+/).map((p) => p[0]).join('').toUpperCase().slice(0, 2) : 'U');
