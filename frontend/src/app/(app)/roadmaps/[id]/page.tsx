'use client';
import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown, ChevronRight, CheckCircle2, Circle, Lock,
  Clock, Zap, BookOpen, Layers, Target, TrendingUp,
  BarChart2, Loader2
} from 'lucide-react';
import { roadmapApi } from '@/lib/api';
import { Roadmap, RoadmapPhase, RoadmapTopic, RoadmapTask } from '@/types';
import { cn, formatMinutes, getTaskTypeColor, getTaskTypeIcon } from '@/lib/utils';

export default function RoadmapDetailPage() {
  const params = useParams();
  const roadmapId = Number(params.id);
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedPhases, setExpandedPhases] = useState<Set<number>>(new Set([0]));
  const [expandedTopics, setExpandedTopics] = useState<Set<number>>(new Set());
  const [completingTask, setCompletingTask] = useState<number | null>(null);

  const fetchRoadmap = useCallback(async () => {
    try {
      const res = await roadmapApi.get(roadmapId);
      setRoadmap(res.data);
      // Auto-expand active phase
      const activePhase = res.data.phases.find((p: RoadmapPhase) => !p.is_completed && !p.is_locked);
      if (activePhase) {
        setExpandedPhases(new Set([activePhase.order_index]));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [roadmapId]);

  useEffect(() => { fetchRoadmap(); }, [fetchRoadmap]);

  const togglePhase = (idx: number) => {
    setExpandedPhases(prev => {
      const next = new Set(prev);
      next.has(idx) ? next.delete(idx) : next.add(idx);
      return next;
    });
  };

  const toggleTopic = (id: number) => {
    setExpandedTopics(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleCompleteTask = async (task: RoadmapTask) => {
    setCompletingTask(task.id);
    try {
      await roadmapApi.completeTask(task.id, {
        is_completed: !task.is_completed,
        study_minutes: task.estimated_minutes,
      });
      await fetchRoadmap();
    } catch (err) {
      console.error(err);
    } finally {
      setCompletingTask(null);
    }
  };

  if (loading) {
    return (
      <div className="p-6 space-y-4 max-w-4xl mx-auto">
        <div className="h-32 rounded-xl shimmer" />
        {[...Array(3)].map((_, i) => <div key={i} className="h-24 rounded-xl shimmer" />)}
      </div>
    );
  }

  if (!roadmap) {
    return (
      <div className="p-6 text-center text-gray-400">
        <p>Roadmap not found.</p>
      </div>
    );
  }

  const totalTasks = roadmap.phases.flatMap(p => p.topics.flatMap(t => t.tasks)).length;
  const completedTasks = roadmap.phases.flatMap(p => p.topics.flatMap(t => t.tasks)).filter(t => t.is_completed).length;
  const totalHours = roadmap.phases.flatMap(p => p.topics).reduce((sum, t) => sum + t.estimated_hours, 0);

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <div className="glass-card p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs text-pm-cyan bg-pm-cyan/10 border border-pm-cyan/20 px-2 py-0.5 rounded-full">
                  {roadmap.skill_area}
                </span>
                <span className="text-xs text-gray-500">{roadmap.duration_weeks} weeks · {roadmap.daily_hours}h/day</span>
              </div>
              <h1 className="text-2xl font-bold text-white mb-2">{roadmap.title}</h1>
              {roadmap.description && <p className="text-gray-400 text-sm">{roadmap.description}</p>}
              {roadmap.target_goal && (
                <div className="flex items-start gap-2 mt-3 p-3 bg-pm-surface rounded-lg border border-pm-border">
                  <Target className="w-4 h-4 text-pm-violet mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-gray-300">{roadmap.target_goal}</p>
                </div>
              )}
            </div>

            {/* Circular progress */}
            <div className="text-center flex-shrink-0">
              <CircularProgress value={roadmap.completion_percentage} size={80} />
              <p className="text-xs text-gray-400 mt-1">Complete</p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-3 mt-4 pt-4 border-t border-pm-border">
            {[
              { icon: Layers, label: 'Phases', value: roadmap.phases.length, color: 'text-pm-violet' },
              { icon: BookOpen, label: 'Tasks', value: `${completedTasks}/${totalTasks}`, color: 'text-pm-cyan' },
              { icon: Clock, label: 'Est. Hours', value: `${totalHours.toFixed(0)}h`, color: 'text-pm-amber' },
              { icon: TrendingUp, label: 'Progress', value: `${roadmap.completion_percentage.toFixed(0)}%`, color: 'text-pm-emerald' },
            ].map(s => (
              <div key={s.label} className="text-center">
                <s.icon className={cn('w-4 h-4 mx-auto mb-1', s.color)} />
                <p className={cn('font-bold text-sm', s.color)}>{s.value}</p>
                <p className="text-xs text-gray-500">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Phases */}
      <div className="space-y-3">
        {roadmap.phases.map((phase, phaseIdx) => (
          <motion.div
            key={phase.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: phaseIdx * 0.05 }}
          >
            <PhaseCard
              phase={phase}
              isExpanded={expandedPhases.has(phase.order_index)}
              onToggle={() => togglePhase(phase.order_index)}
              expandedTopics={expandedTopics}
              onToggleTopic={toggleTopic}
              onCompleteTask={handleCompleteTask}
              completingTask={completingTask}
            />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function PhaseCard({ phase, isExpanded, onToggle, expandedTopics, onToggleTopic, onCompleteTask, completingTask }: {
  phase: RoadmapPhase;
  isExpanded: boolean;
  onToggle: () => void;
  expandedTopics: Set<number>;
  onToggleTopic: (id: number) => void;
  onCompleteTask: (task: RoadmapTask) => void;
  completingTask: number | null;
}) {
  const phaseColor = phase.is_completed ? 'border-pm-emerald/30 bg-pm-emerald/5'
    : phase.is_locked ? 'border-pm-border opacity-60'
    : 'border-pm-cyan/20 bg-pm-cyan/3';

  return (
    <div className={cn('rounded-xl border transition-all', phaseColor, 'overflow-hidden')}>
      {/* Phase header */}
      <button
        className="w-full p-4 flex items-center gap-3 text-left hover:bg-white/[0.02] transition-colors"
        onClick={onToggle}
        disabled={phase.is_locked}
      >
        <div className={cn(
          'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-sm font-bold',
          phase.is_completed ? 'bg-pm-emerald/20 text-pm-emerald'
            : phase.is_locked ? 'bg-pm-muted/30 text-gray-600'
            : 'bg-pm-cyan/15 text-pm-cyan'
        )}>
          {phase.is_locked ? <Lock className="w-4 h-4" /> : phase.is_completed ? <CheckCircle2 className="w-4 h-4" /> : phase.order_index + 1}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-white text-sm">{phase.title}</h3>
            {phase.is_locked && <span className="text-xs text-gray-600 bg-pm-muted/30 px-2 py-0.5 rounded-full">Locked</span>}
            {phase.is_completed && <span className="text-xs text-pm-emerald bg-pm-emerald/10 px-2 py-0.5 rounded-full">Completed</span>}
          </div>
          {phase.description && <p className="text-xs text-gray-500 mt-0.5 truncate">{phase.description}</p>}
        </div>

        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="text-right">
            <p className="text-xs font-medium text-pm-cyan">{phase.completion_percentage.toFixed(0)}%</p>
            <p className="text-xs text-gray-500">{phase.duration_weeks}w</p>
          </div>
          <div className="w-24">
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${phase.completion_percentage}%` }} />
            </div>
          </div>
          {!phase.is_locked && (
            isExpanded ? <ChevronDown className="w-4 h-4 text-gray-400" /> : <ChevronRight className="w-4 h-4 text-gray-400" />
          )}
        </div>
      </button>

      {/* Phase content */}
      <AnimatePresence initial={false}>
        {isExpanded && !phase.is_locked && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="border-t border-pm-border px-4 pb-3 pt-2 space-y-2">
              {phase.topics.map((topic) => (
                <TopicCard
                  key={topic.id}
                  topic={topic}
                  isExpanded={expandedTopics.has(topic.id)}
                  onToggle={() => onToggleTopic(topic.id)}
                  onCompleteTask={onCompleteTask}
                  completingTask={completingTask}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function TopicCard({ topic, isExpanded, onToggle, onCompleteTask, completingTask }: {
  topic: RoadmapTopic;
  isExpanded: boolean;
  onToggle: () => void;
  onCompleteTask: (task: RoadmapTask) => void;
  completingTask: number | null;
}) {
  return (
    <div className="rounded-lg border border-pm-border bg-pm-surface/50 overflow-hidden">
      <button
        className="w-full p-3 flex items-center gap-3 text-left hover:bg-white/[0.02] transition-colors"
        onClick={onToggle}
      >
        <div className={cn(
          'w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0',
          topic.is_completed ? 'bg-pm-emerald/20' : 'bg-pm-violet/15'
        )}>
          {topic.is_completed
            ? <CheckCircle2 className="w-3.5 h-3.5 text-pm-emerald" />
            : <BarChart2 className="w-3.5 h-3.5 text-pm-violet" />}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-white">{topic.title}</p>
          <p className="text-xs text-gray-500 mt-0.5">
            {topic.tasks.filter(t => t.is_completed).length}/{topic.tasks.length} tasks · {topic.estimated_hours}h
          </p>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <div className="w-16">
            <div className="progress-bar">
              <div className="h-full bg-pm-violet rounded-full transition-all duration-500"
                style={{ width: `${topic.completion_percentage}%` }} />
            </div>
          </div>
          {isExpanded ? <ChevronDown className="w-3.5 h-3.5 text-gray-500" /> : <ChevronRight className="w-3.5 h-3.5 text-gray-500" />}
        </div>
      </button>

      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="overflow-hidden"
          >
            <div className="border-t border-pm-border/50 px-3 py-2 space-y-1.5">
              {topic.tasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  onComplete={() => onCompleteTask(task)}
                  isLoading={completingTask === task.id}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function TaskRow({ task, onComplete, isLoading }: {
  task: RoadmapTask;
  onComplete: () => void;
  isLoading: boolean;
}) {
  return (
    <motion.div
      layout
      className={cn(
        'flex items-start gap-2.5 p-2.5 rounded-lg cursor-pointer group transition-all',
        task.is_completed
          ? 'opacity-50'
          : 'hover:bg-white/[0.03]'
      )}
      onClick={onComplete}
    >
      <div className="mt-0.5 flex-shrink-0">
        {isLoading ? (
          <Loader2 className="w-4 h-4 text-pm-cyan animate-spin" />
        ) : task.is_completed ? (
          <CheckCircle2 className="w-4 h-4 text-pm-emerald" />
        ) : (
          <Circle className="w-4 h-4 text-gray-600 group-hover:text-pm-cyan transition-colors" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn('text-sm', task.is_completed ? 'line-through text-gray-500' : 'text-gray-200')}>
          {task.title}
        </p>
        {task.description && !task.is_completed && (
          <p className="text-xs text-gray-600 mt-0.5 line-clamp-1">{task.description}</p>
        )}
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <span className={cn('text-xs px-1.5 py-0.5 rounded border font-mono', getTaskTypeColor(task.task_type))}>
          {getTaskTypeIcon(task.task_type)} {task.task_type}
        </span>
        <span className="text-xs text-gray-600 flex items-center gap-0.5">
          <Clock className="w-3 h-3" />{formatMinutes(task.estimated_minutes)}
        </span>
        {task.confidence_level && (
          <span className="text-xs">
            {'⭐'.repeat(task.confidence_level)}
          </span>
        )}
      </div>
    </motion.div>
  );
}

function CircularProgress({ value, size = 80 }: { value: number; size?: number }) {
  const radius = (size - 10) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#1F2937" strokeWidth={6} />
      <motion.circle
        cx={size / 2} cy={size / 2} r={radius} fill="none"
        stroke="#00D4FF" strokeWidth={6} strokeLinecap="round"
        strokeDasharray={circumference}
        initial={{ strokeDashoffset: circumference }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 1, ease: 'easeOut' }}
      />
      <text x={size / 2} y={size / 2 + 1} textAnchor="middle" dominantBaseline="middle"
        className="rotate-90" style={{ transform: `rotate(90deg) translate(0px, -${size}px)`, fill: '#00D4FF', fontSize: '14px', fontWeight: 'bold' }}>
      </text>
    </svg>
  );
}
