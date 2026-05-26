'use client';
import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Flame, Zap, BookOpen, Target, Clock, CheckCircle2,
  Circle, TrendingUp, ChevronRight, Plus, Sparkles, BarChart2
} from 'lucide-react';
import Link from 'next/link';
import { dashboardApi, roadmapApi } from '@/lib/api';
import { DashboardData, TodayTask } from '@/types';
import { cn, formatMinutes, getTaskTypeColor, getTaskTypeIcon } from '@/lib/utils';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const stagger = {
  container: { animate: { transition: { staggerChildren: 0.07 } } },
  item: {
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0, transition: { duration: 0.3 } },
  },
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [completingTask, setCompletingTask] = useState<number | null>(null);
  const [localTasks, setLocalTasks] = useState<TodayTask[]>([]);

  const fetchDashboard = useCallback(async () => {
    try {
      const res = await dashboardApi.get();
      setData(res.data);
      setLocalTasks(res.data.todays_tasks || []);
    } catch (err) {
      console.error('Dashboard error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleCompleteTask = async (taskId: number, currentState: boolean) => {
    setCompletingTask(taskId);
    try {
      await roadmapApi.completeTask(taskId, {
        is_completed: !currentState,
        study_minutes: 30,
      });
      setLocalTasks(prev =>
        prev.map(t => t.task_id === taskId ? { ...t, is_completed: !currentState } : t)
      );
      // Refresh dashboard after completion
      const res = await dashboardApi.get();
      setData(res.data);
    } catch (err) {
      console.error('Task complete error:', err);
    } finally {
      setCompletingTask(null);
    }
  };

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-32 rounded-xl shimmer" />
        ))}
      </div>
    );
  }

  if (!data) return null;

  const completedToday = localTasks.filter(t => t.is_completed).length;
  const totalToday = localTasks.length;
  const todayProgress = totalToday > 0 ? (completedToday / totalToday) * 100 : 0;
  const totalMinutesToday = localTasks
    .filter(t => t.is_completed)
    .reduce((sum, t) => sum + t.estimated_minutes, 0);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <motion.div variants={stagger.container} initial="initial" animate="animate" className="space-y-6">

        {/* Welcome header */}
        <motion.div variants={stagger.item} className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">{data.user_greeting} 👋</h1>
            <div className="flex items-center gap-2 mt-1">
              {data.streak > 0 ? (
                <span className="text-pm-amber flex items-center gap-1 text-sm font-medium">
                  <Flame className="w-4 h-4" />
                  You&apos;re on a <strong>{data.streak}-day streak!</strong> Keep it going 🔥
                </span>
              ) : (
                <span className="text-gray-400 text-sm">Start your streak today by completing tasks!</span>
              )}
            </div>
          </div>
          <Link href="/roadmaps/new"
            className="pm-btn-primary flex items-center gap-2 text-sm py-2.5">
            <Plus className="w-4 h-4" /> New Roadmap
          </Link>
        </motion.div>

        {/* Stats row */}
        <motion.div variants={stagger.item} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Day Streak', value: data.streak, icon: Flame, color: 'text-pm-amber', bg: 'bg-pm-amber/10 border-pm-amber/20' },
            { label: 'XP Points', value: data.xp_points.toLocaleString(), icon: Zap, color: 'text-pm-cyan', bg: 'bg-pm-cyan/10 border-pm-cyan/20' },
            { label: 'Active Roadmaps', value: data.active_roadmaps, icon: Map2, color: 'text-pm-violet', bg: 'bg-pm-violet/10 border-pm-violet/20' },
            { label: 'Level', value: data.level, icon: TrendingUp, color: 'text-pm-emerald', bg: 'bg-pm-emerald/10 border-pm-emerald/20' },
          ].map((stat) => (
            <div key={stat.label} className={cn('glass-card p-4 border', stat.bg)}>
              <div className="flex items-center justify-between mb-2">
                <stat.icon className={cn('w-5 h-5', stat.color)} />
                <span className={cn('text-2xl font-bold', stat.color)}>{stat.value}</span>
              </div>
              <p className="text-gray-400 text-xs">{stat.label}</p>
            </div>
          ))}
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Today's Plan - PRIMARY CARD */}
          <motion.div variants={stagger.item} className="lg:col-span-2">
            <div className="glass-card overflow-hidden">
              {/* Card header */}
              <div className="p-5 border-b border-pm-border flex items-center justify-between">
                <div>
                  <h2 className="font-bold text-white flex items-center gap-2">
                    <Target className="w-5 h-5 text-pm-cyan" />
                    Today&apos;s Execution Plan
                  </h2>
                  <p className="text-xs text-gray-400 mt-0.5">{completedToday}/{totalToday} tasks · {formatMinutes(totalMinutesToday)} studied</p>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-bold text-pm-cyan">{Math.round(todayProgress)}%</span>
                  <p className="text-xs text-gray-500">done</p>
                </div>
              </div>

              {/* Progress bar */}
              <div className="h-1 bg-pm-border">
                <motion.div
                  className="h-full bg-gradient-to-r from-pm-cyan to-blue-500"
                  initial={{ width: 0 }}
                  animate={{ width: `${todayProgress}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                />
              </div>

              {/* Task list */}
              <div className="p-3 space-y-2 max-h-[420px] overflow-y-auto">
                {localTasks.length === 0 ? (
                  <div className="text-center py-12">
                    <Sparkles className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                    <p className="text-gray-400 font-medium">No tasks yet</p>
                    <p className="text-gray-600 text-sm mt-1">Create a roadmap to start your daily execution</p>
                    <Link href="/roadmaps/new" className="pm-btn-primary inline-flex items-center gap-2 mt-4 text-sm py-2">
                      <Plus className="w-4 h-4" /> Create Roadmap
                    </Link>
                  </div>
                ) : (
                  localTasks.map((task) => (
                    <motion.div
                      key={task.task_id}
                      layout
                      className={cn(
                        'flex items-start gap-3 p-3 rounded-lg border transition-all duration-200 cursor-pointer group',
                        task.is_completed
                          ? 'bg-pm-emerald/5 border-pm-emerald/20 opacity-60'
                          : 'bg-pm-surface border-pm-border hover:border-pm-cyan/30'
                      )}
                      onClick={() => handleCompleteTask(task.task_id, task.is_completed)}
                    >
                      <div className="mt-0.5 flex-shrink-0">
                        {completingTask === task.task_id ? (
                          <div className="w-4 h-4 border-2 border-pm-cyan border-t-transparent rounded-full animate-spin" />
                        ) : task.is_completed ? (
                          <CheckCircle2 className="w-4 h-4 text-pm-emerald" />
                        ) : (
                          <Circle className="w-4 h-4 text-gray-500 group-hover:text-pm-cyan transition-colors" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={cn('text-sm font-medium', task.is_completed ? 'line-through text-gray-500' : 'text-white')}>
                          {task.task_title}
                        </p>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          <span className="text-xs text-gray-500">{task.topic_title}</span>
                          <span className="text-gray-700">·</span>
                          <span className={cn('text-xs px-1.5 py-0.5 rounded border font-mono', getTaskTypeColor(task.task_type))}>
                            {getTaskTypeIcon(task.task_type)} {task.task_type}
                          </span>
                          <span className="text-gray-700">·</span>
                          <span className="text-xs text-gray-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />{formatMinutes(task.estimated_minutes)}
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 truncate mt-0.5">{task.roadmap_title}</p>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            </div>
          </motion.div>

          {/* Right column */}
          <div className="space-y-4">
            {/* Weekly activity */}
            <motion.div variants={stagger.item} className="glass-card p-5">
              <h3 className="font-semibold text-white flex items-center gap-2 mb-4 text-sm">
                <BarChart2 className="w-4 h-4 text-pm-cyan" /> Weekly Activity
              </h3>
              <ResponsiveContainer width="100%" height={120}>
                <BarChart data={data.weekly_progress} barSize={20}>
                  <XAxis dataKey="day" tick={{ fill: '#6B7280', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis hide />
                  <Tooltip
                    contentStyle={{ background: '#111827', border: '1px solid #1F2937', borderRadius: '8px', fontSize: '12px' }}
                    labelStyle={{ color: '#9CA3AF' }}
                    itemStyle={{ color: '#00D4FF' }}
                    formatter={(v: number) => [`${v} tasks`, 'Completed']}
                  />
                  <Bar dataKey="tasks_completed" fill="#00D4FF" radius={[4, 4, 0, 0]} opacity={0.8} />
                </BarChart>
              </ResponsiveContainer>
            </motion.div>

            {/* Roadmap progress */}
            <motion.div variants={stagger.item} className="glass-card p-5">
              <h3 className="font-semibold text-white flex items-center gap-2 mb-4 text-sm">
                <BookOpen className="w-4 h-4 text-pm-violet" /> Roadmap Progress
              </h3>
              {data.active_roadmaps === 0 ? (
                <div className="text-center py-4">
                  <p className="text-gray-500 text-sm">No active roadmaps</p>
                  <Link href="/roadmaps/new" className="text-pm-cyan text-xs hover:underline mt-2 block">
                    Create your first roadmap →
                  </Link>
                </div>
              ) : (
                <div className="text-center">
                  <div className="text-3xl font-bold gradient-text-violet mb-1">
                    {data.active_roadmaps}
                  </div>
                  <p className="text-gray-400 text-xs">active roadmaps</p>
                  <Link href="/roadmaps"
                    className="mt-3 flex items-center justify-center gap-1 text-pm-cyan text-xs hover:underline">
                    View all <ChevronRight className="w-3 h-3" />
                  </Link>
                </div>
              )}
            </motion.div>

            {/* Recent achievements */}
            {data.recent_achievements.length > 0 && (
              <motion.div variants={stagger.item} className="glass-card p-5">
                <h3 className="font-semibold text-white flex items-center gap-2 mb-3 text-sm">
                  <span>🏆</span> Recent Wins
                </h3>
                <div className="space-y-2">
                  {data.recent_achievements.map((ach, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm">
                      <span className="text-lg">{ach.icon || '⭐'}</span>
                      <span className="text-gray-300 text-xs">{ach.title}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// Inline Map icon to avoid import collision
function Map2({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
    </svg>
  );
}
