'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Area, AreaChart
} from 'recharts';
import { BarChart2, Clock, Zap, Flame, TrendingUp, Target } from 'lucide-react';
import { dashboardApi } from '@/lib/api';
import { DashboardData } from '@/types';
import { useAuthStore } from '@/lib/store';
import { getLevelTitle } from '@/lib/utils';

const TOOLTIP_STYLE = {
  contentStyle: { background: '#111827', border: '1px solid #1F2937', borderRadius: '8px', fontSize: '12px' },
  labelStyle: { color: '#9CA3AF' },
};

export default function AnalyticsPage() {
  const { user } = useAuthStore();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardApi.get().then(r => setData(r.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading || !data || !user) {
    return (
      <div className="p-6 space-y-4">
        {[...Array(4)].map((_, i) => <div key={i} className="h-48 rounded-xl shimmer" />)}
      </div>
    );
  }

  const totalStudyHours = data.weekly_progress.reduce((s, d) => s + d.study_minutes, 0) / 60;
  const totalXP = data.weekly_progress.reduce((s, d) => s + d.xp_earned, 0);
  const totalTasks = data.weekly_progress.reduce((s, d) => s + d.tasks_completed, 0);
  const avgDaily = totalStudyHours / 7;

  const xpToNext = 500 - (user.xp_points % 500);
  const levelProgress = ((user.xp_points % 500) / 500) * 100;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2 mb-1">
          <BarChart2 className="w-6 h-6 text-pm-cyan" /> Analytics
        </h1>
        <p className="text-gray-400 text-sm">Your learning performance over the past 7 days</p>
      </motion.div>

      {/* Stat cards */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Study Hours (7d)', value: `${totalStudyHours.toFixed(1)}h`, icon: Clock, color: 'text-pm-cyan', bg: 'bg-pm-cyan/10 border-pm-cyan/20' },
          { label: 'XP Earned (7d)', value: totalXP, icon: Zap, color: 'text-pm-amber', bg: 'bg-pm-amber/10 border-pm-amber/20' },
          { label: 'Tasks Done (7d)', value: totalTasks, icon: Target, color: 'text-pm-emerald', bg: 'bg-pm-emerald/10 border-pm-emerald/20' },
          { label: 'Daily Average', value: `${avgDaily.toFixed(1)}h`, icon: TrendingUp, color: 'text-pm-violet', bg: 'bg-pm-violet/10 border-pm-violet/20' },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
            className={`glass-card p-4 border ${s.bg}`}>
            <s.icon className={`w-5 h-5 ${s.color} mb-2`} />
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-gray-400 mt-0.5">{s.label}</p>
          </motion.div>
        ))}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tasks completed chart */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="glass-card p-5">
          <h3 className="font-semibold text-white mb-4 text-sm flex items-center gap-2">
            <Target className="w-4 h-4 text-pm-cyan" /> Daily Tasks Completed
          </h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={data.weekly_progress} barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
              <XAxis dataKey="day" tick={{ fill: '#6B7280', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#6B7280', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [v, 'Tasks']} />
              <Bar dataKey="tasks_completed" fill="#00D4FF" radius={[4, 4, 0, 0]} opacity={0.85} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Study time chart */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}
          className="glass-card p-5">
          <h3 className="font-semibold text-white mb-4 text-sm flex items-center gap-2">
            <Clock className="w-4 h-4 text-pm-violet" /> Study Time (minutes)
          </h3>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={data.weekly_progress}>
              <defs>
                <linearGradient id="studyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
              <XAxis dataKey="day" tick={{ fill: '#6B7280', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#6B7280', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [`${v}m`, 'Study time']} />
              <Area type="monotone" dataKey="study_minutes" stroke="#7C3AED" strokeWidth={2}
                fill="url(#studyGrad)" dot={{ fill: '#7C3AED', strokeWidth: 0, r: 4 }} />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* XP trend */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }}
          className="glass-card p-5">
          <h3 className="font-semibold text-white mb-4 text-sm flex items-center gap-2">
            <Zap className="w-4 h-4 text-pm-amber" /> XP Earned Per Day
          </h3>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={data.weekly_progress}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" vertical={false} />
              <XAxis dataKey="day" tick={{ fill: '#6B7280', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#6B7280', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [v, 'XP']} />
              <Line type="monotone" dataKey="xp_earned" stroke="#FFB800" strokeWidth={2}
                dot={{ fill: '#FFB800', strokeWidth: 0, r: 4 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Level progress */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }}
          className="glass-card p-5">
          <h3 className="font-semibold text-white mb-4 text-sm flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-pm-emerald" /> Level Progress
          </h3>

          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-full border-4 border-pm-cyan/30 flex items-center justify-center bg-pm-cyan/10">
              <span className="text-xl font-bold text-pm-cyan">{user.level}</span>
            </div>
            <div>
              <p className="font-semibold text-white">{getLevelTitle(user.level)}</p>
              <p className="text-xs text-gray-400">{user.xp_points} total XP</p>
              <p className="text-xs text-gray-500">{xpToNext} XP to level {user.level + 1}</p>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs text-gray-500 mb-2">
              <span>Level {user.level}</span>
              <span>{levelProgress.toFixed(0)}%</span>
              <span>Level {user.level + 1}</span>
            </div>
            <div className="progress-bar h-3 rounded-full">
              <motion.div
                className="h-full bg-gradient-to-r from-pm-cyan to-pm-violet rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${levelProgress}%` }}
                transition={{ duration: 1, ease: 'easeOut' }}
              />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="bg-pm-surface rounded-lg p-3 border border-pm-border text-center">
              <Flame className="w-4 h-4 text-pm-amber mx-auto mb-1" />
              <p className="text-lg font-bold text-pm-amber">{user.current_streak}</p>
              <p className="text-xs text-gray-500">Current streak</p>
            </div>
            <div className="bg-pm-surface rounded-lg p-3 border border-pm-border text-center">
              <Flame className="w-4 h-4 text-orange-400 mx-auto mb-1" />
              <p className="text-lg font-bold text-orange-400">{user.longest_streak}</p>
              <p className="text-xs text-gray-500">Best streak</p>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
