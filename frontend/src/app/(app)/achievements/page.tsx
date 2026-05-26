'use client';
import { motion } from 'framer-motion';
import { Trophy, Lock, Flame, Zap, Target, BookOpen, Star } from 'lucide-react';
import { useAuthStore } from '@/lib/store';
import { cn } from '@/lib/utils';

const ACHIEVEMENTS = [
  { key: 'first_task', title: 'First Step', desc: 'Complete your first task', icon: '🎯', xp: 50, condition: 'Complete 1 task', unlocked: true },
  { key: 'streak_3', title: 'On Fire', desc: '3-day learning streak', icon: '🔥', xp: 100, condition: '3 day streak', unlocked: false },
  { key: 'streak_7', title: 'Week Warrior', desc: '7-day learning streak', icon: '⚡', xp: 250, condition: '7 day streak', unlocked: false },
  { key: 'streak_30', title: 'Unstoppable', desc: '30-day learning streak', icon: '🌟', xp: 1000, condition: '30 day streak', unlocked: false },
  { key: 'first_roadmap', title: 'Pathfinder', desc: 'Create your first roadmap', icon: '🗺️', xp: 100, condition: 'Create 1 roadmap', unlocked: false },
  { key: 'complete_phase', title: 'Phase Master', desc: 'Complete a full phase', icon: '🏆', xp: 300, condition: 'Complete a phase', unlocked: false },
  { key: 'tasks_10', title: 'Task Crusher', desc: 'Complete 10 tasks', icon: '💪', xp: 150, condition: 'Complete 10 tasks', unlocked: false },
  { key: 'tasks_50', title: 'Dedicated Learner', desc: 'Complete 50 tasks', icon: '📚', xp: 500, condition: 'Complete 50 tasks', unlocked: false },
  { key: 'tasks_100', title: 'Centurion', desc: 'Complete 100 tasks', icon: '🎖️', xp: 1000, condition: 'Complete 100 tasks', unlocked: false },
  { key: 'level_5', title: 'Practitioner', desc: 'Reach level 5', icon: '🌿', xp: 200, condition: 'Reach level 5', unlocked: false },
  { key: 'level_10', title: 'Expert', desc: 'Reach level 10', icon: '🌳', xp: 500, condition: 'Reach level 10', unlocked: false },
  { key: 'complete_roadmap', title: 'Road Conquered', desc: 'Complete a full roadmap', icon: '🏅', xp: 2000, condition: 'Complete a roadmap', unlocked: false },
];

export default function AchievementsPage() {
  const { user } = useAuthStore();

  if (!user) return null;

  const unlockedCount = ACHIEVEMENTS.filter(a => a.unlocked).length;

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2 mb-1">
          <Trophy className="w-6 h-6 text-pm-amber" /> Achievements
        </h1>
        <p className="text-gray-400 text-sm">{unlockedCount}/{ACHIEVEMENTS.length} unlocked · {user.xp_points} total XP</p>
      </motion.div>

      {/* XP Summary */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
        className="glass-card p-5 border-pm-amber/20 mb-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-pm-amber/15 border border-pm-amber/25 flex items-center justify-center">
            <Star className="w-7 h-7 text-pm-amber" />
          </div>
          <div className="flex-1">
            <p className="font-bold text-white text-lg">{user.xp_points.toLocaleString()} XP</p>
            <p className="text-gray-400 text-sm">Level {user.level} · {user.longest_streak} day best streak</p>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-1 text-pm-amber">
              <Flame className="w-4 h-4" />
              <span className="font-bold">{user.current_streak}</span>
            </div>
            <p className="text-xs text-gray-500">day streak</p>
          </div>
        </div>
      </motion.div>

      {/* Achievement grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {ACHIEVEMENTS.map((ach, i) => (
          <motion.div
            key={ach.key}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.04 }}
          >
            <AchievementCard achievement={ach} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function AchievementCard({ achievement }: {
  achievement: {
    key: string; title: string; desc: string; icon: string;
    xp: number; condition: string; unlocked: boolean;
  }
}) {
  return (
    <div className={cn(
      'glass-card p-4 transition-all',
      achievement.unlocked
        ? 'border-pm-amber/30 bg-pm-amber/5'
        : 'opacity-60 grayscale'
    )}>
      <div className="flex items-start gap-3">
        <div className={cn(
          'w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0',
          achievement.unlocked ? 'bg-pm-amber/15' : 'bg-pm-muted/30'
        )}>
          {achievement.unlocked ? achievement.icon : <Lock className="w-5 h-5 text-gray-600" />}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className={cn('font-semibold text-sm', achievement.unlocked ? 'text-white' : 'text-gray-500')}>
              {achievement.title}
            </h3>
            <span className={cn(
              'text-xs px-1.5 py-0.5 rounded flex items-center gap-0.5 flex-shrink-0',
              achievement.unlocked ? 'text-pm-amber bg-pm-amber/10' : 'text-gray-600 bg-pm-muted/30'
            )}>
              <Zap className="w-2.5 h-2.5" />{achievement.xp}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">{achievement.desc}</p>
          <p className="text-xs text-gray-600 mt-1 flex items-center gap-1">
            <Target className="w-2.5 h-2.5" />{achievement.condition}
          </p>
          {achievement.unlocked && (
            <span className="inline-flex items-center gap-1 text-xs text-pm-emerald mt-1.5">
              <BookOpen className="w-3 h-3" /> Unlocked
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
