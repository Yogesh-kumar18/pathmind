'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Settings, LogOut, User, Shield, Bell, Palette } from 'lucide-react';
import { useAuthStore } from '@/lib/store';
import { authApi } from '@/lib/api';

export default function SettingsPage() {
  const router = useRouter();
  const { user, clearAuth } = useAuthStore();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [profile, setProfile] = useState({
    username: user?.username || '',
    first_name: user?.first_name || '',
    last_name: user?.last_name || '',
    study_hours_per_day: user?.study_hours_per_day || 2,
    goals: user?.goals || '',
  });
  const [saving, setSaving] = useState(false);

  const handleLogout = () => {
    if (confirmLogout) {
      clearAuth();
      router.push('/login');
    } else {
      setConfirmLogout(true);
      setTimeout(() => setConfirmLogout(false), 3000);
    }
  };

  if (!user) return null;
  const displayName = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username;

  const saveProfile = async () => {
    setSaving(true);
    try {
      const res = await authApi.updateMe(profile);
      localStorage.setItem('pathmind_user', JSON.stringify(res.data));
      window.location.reload();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2 mb-6">
          <Settings className="w-6 h-6 text-pm-cyan" /> Settings
        </h1>

        <div className="space-y-4">
          {/* Profile */}
          <div className="glass-card p-5">
            <h2 className="font-semibold text-white flex items-center gap-2 mb-4 text-sm">
              <User className="w-4 h-4 text-pm-cyan" /> Profile
            </h2>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-pm-cyan to-pm-violet flex items-center justify-center text-xl font-bold text-white">
                {displayName.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-semibold text-white">{displayName}</p>
                <p className="text-gray-400 text-sm">@{user.username}</p>
                <p className="text-gray-500 text-sm">{user.email}</p>
              </div>
            </div>
          </div>

          <div className="glass-card p-5">
            <h2 className="font-semibold text-white flex items-center gap-2 mb-4 text-sm">
              <User className="w-4 h-4 text-pm-cyan" /> Learning Preferences
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input className="pm-input" placeholder="First name" value={profile.first_name} onChange={e => setProfile({ ...profile, first_name: e.target.value })} />
              <input className="pm-input" placeholder="Last name" value={profile.last_name} onChange={e => setProfile({ ...profile, last_name: e.target.value })} />
              <input className="pm-input" placeholder="Username" value={profile.username} onChange={e => setProfile({ ...profile, username: e.target.value })} />
              <input className="pm-input" type="number" min={0.25} step={0.25} placeholder="Study hours/day" value={profile.study_hours_per_day} onChange={e => setProfile({ ...profile, study_hours_per_day: Number(e.target.value) })} />
            </div>
            <textarea className="pm-input mt-3 min-h-24" placeholder="Current learning goals" value={profile.goals} onChange={e => setProfile({ ...profile, goals: e.target.value })} />
            <button onClick={saveProfile} disabled={saving} className="pm-btn-primary mt-3 text-sm">
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>

          {/* Stats */}
          <div className="glass-card p-5">
            <h2 className="font-semibold text-white flex items-center gap-2 mb-4 text-sm">
              <Shield className="w-4 h-4 text-pm-violet" /> Account Stats
            </h2>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-xl font-bold text-pm-cyan">{user.level}</p>
                <p className="text-xs text-gray-500">Level</p>
              </div>
              <div>
                <p className="text-xl font-bold text-pm-amber">{user.current_streak}</p>
                <p className="text-xs text-gray-500">Day Streak</p>
              </div>
              <div>
                <p className="text-xl font-bold text-pm-emerald">{user.xp_points}</p>
                <p className="text-xs text-gray-500">Total XP</p>
              </div>
            </div>
          </div>

          {/* Notifications placeholder */}
          <div className="glass-card p-5 opacity-60">
            <h2 className="font-semibold text-white flex items-center gap-2 mb-2 text-sm">
              <Bell className="w-4 h-4 text-pm-amber" /> Notifications
              <span className="text-xs text-gray-600 bg-pm-muted/50 px-2 py-0.5 rounded-full ml-1">Coming soon</span>
            </h2>
            <p className="text-gray-500 text-sm">Daily reminders, streak alerts, and milestone notifications.</p>
          </div>

          {/* Theme placeholder */}
          <div className="glass-card p-5 opacity-60">
            <h2 className="font-semibold text-white flex items-center gap-2 mb-2 text-sm">
              <Palette className="w-4 h-4 text-pm-violet" /> Appearance
              <span className="text-xs text-gray-600 bg-pm-muted/50 px-2 py-0.5 rounded-full ml-1">Coming soon</span>
            </h2>
            <p className="text-gray-500 text-sm">Custom themes, accent colors, and layout preferences.</p>
          </div>

          {/* Danger zone */}
          <div className="glass-card p-5 border-red-500/20">
            <h2 className="font-semibold text-red-400 flex items-center gap-2 mb-4 text-sm">
              <LogOut className="w-4 h-4" /> Sign Out
            </h2>
            <button
              onClick={handleLogout}
              className={`px-5 py-2.5 rounded-lg border font-medium text-sm transition-all ${
                confirmLogout
                  ? 'bg-red-500 border-red-500 text-white'
                  : 'border-red-500/30 text-red-400 hover:bg-red-500/10'
              }`}
            >
              {confirmLogout ? 'Click again to confirm sign out' : 'Sign out of PathMind'}
            </button>
          </div>
        </div>

        <p className="text-center text-gray-700 text-xs mt-8">
          PathMind v1.0.0 · Built with FastAPI, Next.js, Neon, Render, and Gemini
        </p>
      </motion.div>
    </div>
  );
}

