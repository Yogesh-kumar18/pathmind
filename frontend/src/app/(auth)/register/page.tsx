'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Brain, Mail, Lock, User, ArrowRight } from 'lucide-react';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/lib/store';

export default function RegisterPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [form, setForm] = useState({ email: '', username: '', password: '', first_name: '', last_name: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authApi.register(form);
      setAuth(res.data.user, res.data.access_token);
      router.push('/dashboard');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { detail?: string } } };
      setError(axiosErr.response?.data?.detail || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="w-full max-w-md"
    >
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 mb-4">
          <div className="w-10 h-10 bg-pm-cyan/20 rounded-xl flex items-center justify-center border border-pm-cyan/30">
            <Brain className="w-6 h-6 text-pm-cyan" />
          </div>
          <span className="text-2xl font-bold gradient-text-cyan">PathMind</span>
        </div>
        <h1 className="text-2xl font-bold text-white">Start your journey</h1>
        <p className="text-gray-400 mt-1 text-sm">AI-powered learning execution awaits</p>
      </div>

      <div className="glass-card p-8 glow-cyan">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-gray-400 mb-2 block">First Name</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input type="text" className="pm-input pl-10" placeholder="Alex"
                  value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-2 block">Last Name</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input type="text" className="pm-input pl-10" placeholder="Chen"
                  value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
              </div>
            </div>
          </div>

          <div>
            <label className="text-sm text-gray-400 mb-2 block">Username</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">@</span>
              <input type="text" className="pm-input pl-8" placeholder="alexchen" required
                value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="text-sm text-gray-400 mb-2 block">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input type="email" className="pm-input pl-10" placeholder="you@example.com" required
                value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="text-sm text-gray-400 mb-2 block">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input type="password" className="pm-input pl-10" placeholder="••••••••" required minLength={6}
                value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </div>
          </div>

          {error && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-red-400 text-sm">
              {error}
            </motion.div>
          )}

          <button type="submit" disabled={loading}
            className="pm-btn-primary w-full flex items-center justify-center gap-2 mt-2">
            {loading ? (
              <div className="w-4 h-4 border-2 border-pm-bg border-t-transparent rounded-full animate-spin" />
            ) : (
              <> Create Account <ArrowRight className="w-4 h-4" /></>
            )}
          </button>
        </form>
      </div>

      <p className="text-center mt-6 text-gray-400 text-sm">
        Already have an account?{' '}
        <Link href="/login" className="text-pm-cyan hover:underline font-medium">Sign in</Link>
      </p>
    </motion.div>
  );
}
