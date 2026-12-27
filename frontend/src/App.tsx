import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './components/AuthContext';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import PostReaderPage from './pages/PostReaderPage';
import EditorPage from './pages/EditorPage';
import MyPostsPage from './pages/MyPostsPage';
import LoginPage from './pages/LoginPage';
import CommunitiesPage from './pages/CommunitiesPage';
import ProfilePage from './pages/ProfilePage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col bg-[#fcfbf8] dark:bg-stone-950 text-stone-900 dark:text-stone-100">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/communities" element={<CommunitiesPage />} />
              <Route path="/c/:slug" element={<HomePage />} />
              <Route path="/post/:slug" element={<PostReaderPage />} />
              <Route path="/write" element={<EditorPage />} />
              <Route path="/edit/:id" element={<EditorPage />} />
              <Route path="/my-posts" element={<MyPostsPage />} />
              <Route path="/u/:username" element={<ProfilePage />} />
              <Route path="/login" element={<LoginPage />} />
            </Routes>
          </main>
          <footer className="border-t border-stone-200 dark:border-stone-800 py-6 text-center text-xs text-stone-500">
            InkWell · Articles, Communities &amp; Q&amp;A · Built with React, Express &amp; MongoDB
          </footer>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
