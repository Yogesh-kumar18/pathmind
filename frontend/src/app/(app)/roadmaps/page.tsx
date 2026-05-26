'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Map, Clock, TrendingUp, CheckCircle, Pause, Archive, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { roadmapApi } from '@/lib/api';
import { RoadmapListItem } from '@/types';
import { cn } from '@/lib/utils';

const STATUS_STYLES: Record<string, string> = {
  active: 'text-pm-emerald bg-pm-emerald/10 border-pm-emerald/30',
  paused: 'text-pm-amber bg-pm-amber/10 border-pm-amber/30',
  completed: 'text-pm-cyan bg-pm-cyan/10 border-pm-cyan/30',
  archived: 'text-gray-400 bg-gray-400/10 border-gray-400/30',
};

const STATUS_ICONS: Record<string, React.ElementType> = {
  active: TrendingUp,
  paused: Pause,
  completed: CheckCircle,
  archived: Archive,
};

export default function RoadmapsPage() {
  const [roadmaps, setRoadmaps] = useState<RoadmapListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    roadmapApi.list().then(r => {
      setRoadmaps(r.data);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Map className="w-6 h-6 text-pm-cyan" /> My Roadmaps
          </h1>
          <p className="text-gray-400 text-sm mt-1">Your structured paths to skill mastery</p>
        </div>
        <Link href="/roadmaps/new" className="pm-btn-primary flex items-center gap-2 text-sm">
          <Plus className="w-4 h-4" /> New Roadmap
        </Link>
      </div>

      {loading ? (
        <div className="grid gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-28 rounded-xl shimmer" />
          ))}
        </div>
      ) : roadmaps.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="glass-card p-16 text-center">
          <Map className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">No roadmaps yet</h2>
          <p className="text-gray-400 mb-6 max-w-md mx-auto">
            Generate your first AI-powered roadmap. Turn your learning goals into structured daily execution.
          </p>
          <Link href="/roadmaps/new" className="pm-btn-primary inline-flex items-center gap-2">
            <Plus className="w-4 h-4" /> Create Your First Roadmap
          </Link>
        </motion.div>
      ) : (
        <div className="grid gap-4">
          {roadmaps.map((roadmap, i) => {
            const StatusIcon = STATUS_ICONS[roadmap.status] || TrendingUp;
            return (
              <motion.div
                key={roadmap.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
              >
                <Link href={`/roadmaps/${roadmap.id}`}>
                  <div className="glass-card p-5 hover:border-pm-cyan/25 transition-all group cursor-pointer">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-xl bg-pm-violet/15 border border-pm-violet/25 flex items-center justify-center flex-shrink-0">
                        <Map className="w-5 h-5 text-pm-violet" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="font-semibold text-white group-hover:text-pm-cyan transition-colors">
                              {roadmap.title}
                            </h3>
                            {roadmap.skill_area && (
                              <p className="text-xs text-gray-500 mt-0.5">{roadmap.skill_area}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <span className={cn('text-xs px-2 py-1 rounded-md border flex items-center gap-1', STATUS_STYLES[roadmap.status])}>
                              <StatusIcon className="w-3 h-3" />
                              {roadmap.status}
                            </span>
                            <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-pm-cyan transition-colors" />
                          </div>
                        </div>

                        {/* Progress bar */}
                        <div className="mt-3">
                          <div className="flex justify-between text-xs mb-1.5">
                            <span className="text-gray-500">{roadmap.completion_percentage.toFixed(0)}% complete</span>
                            <span className="text-gray-500 flex items-center gap-1">
                              <Clock className="w-3 h-3" /> {roadmap.duration_weeks} weeks
                            </span>
                          </div>
                          <div className="progress-bar">
                            <motion.div
                              className="progress-fill"
                              initial={{ width: 0 }}
                              animate={{ width: `${roadmap.completion_percentage}%` }}
                              transition={{ duration: 0.8, delay: i * 0.06 + 0.2 }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
