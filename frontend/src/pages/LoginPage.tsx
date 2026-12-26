import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Feather } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../components/AuthContext';

export default function LoginPage() {
  const [params] = useSearchParams();
  const [mode, setMode] = useState<'login' | 'register'>(params.get('mode') === 'register' ? 'register' : 'login');
  const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [bio, setBio] = useState('');
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const { setSession } = useAuth(); const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const res = mode === 'login' ? await api.login(email, password) : await api.register({ name, email, password, bio });
      setSession(res.token, res.user); navigate('/');
    } catch (err: any) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm p-7">
        <div className="text-center mb-6">
          <div className="w-10 h-10 mx-auto rounded-full bg-stone-900 text-white flex items-center justify-center mb-3"><Feather className="w-5 h-5" /></div>
          <h1 className="font-serif text-2xl font-bold">{mode === 'login' ? 'Welcome back.' : 'Join InkWell.'}</h1>
        </div>
        <form onSubmit={submit} className="space-y-3.5">
          {mode === 'register' && (<><input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Full Name" className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-transparent text-sm" /><input value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Short Bio (optional)" className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-transparent text-sm" /></>)}
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-transparent text-sm" />
          <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (6+ chars)" className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-transparent text-sm" />
          {error && <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">{error}</div>}
          <button type="submit" disabled={busy} className="w-full py-2.5 rounded-full bg-teal-700 text-white text-sm font-bold">{busy ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
        </form>
        <div className="text-center text-xs text-stone-500 mt-5">{mode === 'login' ? <>No account? <button onClick={() => setMode('register')} className="text-teal-700 font-bold hover:underline">Create one</button></> : <>Have an account? <button onClick={() => setMode('login')} className="text-teal-700 font-bold hover:underline">Sign in</button></>}</div>
        <div className="mt-5 pt-4 border-t border-stone-100 text-[11px] text-stone-500 text-center">Demo: <code>aditi@inkwell.dev</code> / <code>blog1234</code></div>
      </div>
    </div>
  );
}
