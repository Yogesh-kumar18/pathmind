'use client';
import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain, LayoutDashboard, Map, MessageSquare, BarChart3,
  Trophy, Settings, Flame, Zap, ChevronLeft, Menu, Bell
} from 'lucide-react';
import Link from 'next/link';
import { useAuthStore } from '@/lib/store';
import { cn, getLevelTitle } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/roadmaps', icon: Map, label: 'My Roadmaps' },
  { href: '/mentor', icon: MessageSquare, label: 'AI Mentor' },
  { href: '/analytics', icon: BarChart3, label: 'Analytics' },
  { href: '/achievements', icon: Trophy, label: 'Achievements' },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, token, isLoading, initFromStorage } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    initFromStorage();
  }, [initFromStorage]);

  useEffect(() => {
    if (!isLoading && !token) {
      router.replace('/login');
    }
  }, [token, isLoading, router]);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen bg-pm-bg flex items-center justify-center">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 border-2 border-pm-cyan border-t-transparent rounded-full animate-spin" />
          <span className="text-gray-400">Loading PathMind...</span>
        </div>
      </div>
    );
  }

  const xpToNextLevel = 500 - (user.xp_points % 500);
  const levelProgress = ((user.xp_points % 500) / 500) * 100;
  const displayName = [user.first_name, user.last_name].filter(Boolean).join(' ') || user.username;

  return (
    <div className="min-h-screen bg-pm-bg flex">
      {/* Sidebar */}
      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 260, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="h-screen sticky top-0 border-r border-pm-border bg-pm-surface/80 backdrop-blur-sm flex flex-col overflow-hidden z-20"
          >
            <div className="flex-1 overflow-y-auto" style={{ width: 260 }}>
              {/* Logo */}
              <div className="p-5 border-b border-pm-border flex items-center justify-between">
                <Link href="/dashboard" className="flex items-center gap-2.5">
                  <div className="w-8 h-8 bg-pm-cyan/20 rounded-lg flex items-center justify-center border border-pm-cyan/30">
                    <Brain className="w-4 h-4 text-pm-cyan" />
                  </div>
                  <span className="font-bold text-white text-lg">PathMind</span>
                </Link>
                <button onClick={() => setSidebarOpen(false)}
                  className="text-gray-500 hover:text-white transition-colors p-1 rounded">
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>

              {/* User card */}
              <div className="p-4 border-b border-pm-border">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-pm-cyan to-pm-violet flex items-center justify-center text-sm font-bold text-white flex-shrink-0">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-white text-sm truncate">{displayName}</p>
                    <p className="text-xs text-pm-cyan">{getLevelTitle(user.level)} · Lvl {user.level}</p>
                  </div>
                </div>
                {/* XP bar */}
                <div>
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>{user.xp_points} XP</span>
                    <span>{xpToNextLevel} to Lvl {user.level + 1}</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${levelProgress}%` }} />
                  </div>
                </div>
              </div>

              {/* Streak & XP badges */}
              <div className="px-4 py-3 flex gap-2 border-b border-pm-border">
                <div className="flex items-center gap-1.5 bg-pm-amber/10 border border-pm-amber/20 rounded-lg px-2.5 py-1.5 flex-1">
                  <Flame className="w-3.5 h-3.5 text-pm-amber" />
                  <span className="text-pm-amber font-bold text-sm">{user.current_streak}</span>
                  <span className="text-gray-500 text-xs">streak</span>
                </div>
                <div className="flex items-center gap-1.5 bg-pm-cyan/10 border border-pm-cyan/20 rounded-lg px-2.5 py-1.5 flex-1">
                  <Zap className="w-3.5 h-3.5 text-pm-cyan" />
                  <span className="text-pm-cyan font-bold text-sm">{user.xp_points}</span>
                  <span className="text-gray-500 text-xs">XP</span>
                </div>
              </div>

              {/* Navigation */}
              <nav className="p-3 space-y-1">
                <p className="text-xs text-gray-600 uppercase tracking-wider px-3 py-2">Navigation</p>
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                  return (
                    <Link key={item.href} href={item.href}
                      className={cn('sidebar-link', isActive && 'active')}>
                      <Icon className="w-4 h-4 flex-shrink-0" />
                      {item.label}
                    </Link>
                  );
                })}
                <div className="pt-2 border-t border-pm-border mt-2">
                  <Link href="/settings" className={cn('sidebar-link', pathname === '/settings' && 'active')}>
                    <Settings className="w-4 h-4" />
                    Settings
                  </Link>
                </div>
              </nav>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top navbar */}
        <header className="h-14 border-b border-pm-border bg-pm-surface/60 backdrop-blur-sm sticky top-0 z-10 flex items-center px-4 gap-4">
          {!sidebarOpen && (
            <button onClick={() => setSidebarOpen(true)}
              className="text-gray-400 hover:text-white transition-colors">
              <Menu className="w-5 h-5" />
            </button>
          )}

          <div className="flex-1" />

          {/* Streak badge */}
          <div className="flex items-center gap-1.5 bg-pm-amber/10 border border-pm-amber/20 rounded-lg px-3 py-1.5">
            <Flame className="w-4 h-4 text-pm-amber" />
            <span className="text-pm-amber font-bold text-sm">{user.current_streak} day streak</span>
          </div>

          {/* Notifications */}
          <button className="w-8 h-8 rounded-lg border border-pm-border flex items-center justify-center text-gray-400 hover:text-white hover:border-pm-cyan/30 transition-all">
            <Bell className="w-4 h-4" />
          </button>

          {/* Avatar */}
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-pm-cyan to-pm-violet flex items-center justify-center text-xs font-bold text-white cursor-pointer">
            {displayName.charAt(0).toUpperCase()}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="h-full"
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
