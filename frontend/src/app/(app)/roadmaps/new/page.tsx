'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, Sparkles, Clock, Target, ChevronRight, Loader2, BookOpen } from 'lucide-react';
import { roadmapApi } from '@/lib/api';

const EXPERIENCE_LEVELS = [
  { value: 'beginner', label: 'Beginner', desc: 'Starting from scratch', emoji: '🌱' },
  { value: 'intermediate', label: 'Intermediate', desc: 'Some experience', emoji: '🌿' },
  { value: 'advanced', label: 'Advanced', desc: 'Solid foundation', emoji: '🌳' },
];

const DURATION_OPTIONS = [4, 8, 12, 16, 24];
const HOURS_OPTIONS = [1, 1.5, 2, 3, 4];

const SKILL_SUGGESTIONS = [
  'Machine Learning', 'Web Development', 'Data Science', 'System Design',
  'DevOps / Cloud', 'Mobile Development', 'Cybersecurity', 'Blockchain',
  'Deep Learning', 'Full Stack Development', 'Backend Engineering', 'UI/UX Design',
];

export default function NewRoadmapPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    skill: '',
    goal: '',
    duration_weeks: 12,
    daily_hours: 2,
    experience_level: 'beginner',
  });

  const handleGenerate = async () => {
    if (!form.skill.trim() || !form.goal.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await roadmapApi.generate(form);
      router.push(`/roadmaps/${res.data.id}`);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { detail?: string } } };
      setError(e.response?.data?.detail || 'Failed to generate roadmap. Please try again.');
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center max-w-md">
          <div className="w-20 h-20 rounded-full bg-pm-cyan/10 border border-pm-cyan/30 flex items-center justify-center mx-auto mb-6 animate-glow-pulse">
            <Brain className="w-10 h-10 text-pm-cyan animate-pulse" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-3">Generating Your Roadmap</h2>
          <p className="text-gray-400 mb-6">
            AI is crafting a personalized, structured learning path for <strong className="text-pm-cyan">{form.skill}</strong>...
          </p>
          <div className="glass-card p-4 text-left space-y-3">
            {['Analyzing skill requirements...', 'Creating phase structure...', 'Generating daily tasks...', 'Adding projects & checkpoints...'].map((s, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.8 }}
                className="flex items-center gap-2 text-sm text-gray-400">
                <Loader2 className="w-3.5 h-3.5 text-pm-cyan animate-spin flex-shrink-0" />
                {s}
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 text-gray-500 text-sm mb-4">
          <span className={step >= 1 ? 'text-pm-cyan' : ''}>Skill</span>
          <ChevronRight className="w-3 h-3" />
          <span className={step >= 2 ? 'text-pm-cyan' : ''}>Configure</span>
          <ChevronRight className="w-3 h-3" />
          <span className={step >= 3 ? 'text-pm-cyan' : ''}>Generate</span>
        </div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-pm-cyan" />
          {step === 1 ? 'What do you want to master?' : step === 2 ? 'Configure your roadmap' : 'Ready to generate'}
        </h1>
        <p className="text-gray-400 text-sm mt-1">
          {step === 1 ? 'Choose a skill and define your goal clearly.' :
           step === 2 ? 'Set your timeline and daily commitment.' :
           'Review your settings and generate your AI roadmap.'}
        </p>
      </div>

      <AnimatePresence mode="wait">
        {/* Step 1: Skill & Goal */}
        {step === 1 && (
          <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
            className="space-y-6">
            <div>
              <label className="text-sm text-gray-400 mb-2 block">What skill do you want to learn?</label>
              <input
                className="pm-input text-lg"
                placeholder="e.g. Machine Learning, Web Development..."
                value={form.skill}
                onChange={e => setForm({ ...form, skill: e.target.value })}
              />
              {/* Suggestions */}
              <div className="flex flex-wrap gap-2 mt-3">
                {SKILL_SUGGESTIONS.map(s => (
                  <button key={s} onClick={() => setForm({ ...form, skill: s })}
                    className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
                      form.skill === s
                        ? 'bg-pm-cyan/15 border-pm-cyan/40 text-pm-cyan'
                        : 'border-pm-border text-gray-400 hover:border-pm-cyan/30 hover:text-gray-200'
                    }`}>
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm text-gray-400 mb-2 block flex items-center gap-1">
                <Target className="w-3.5 h-3.5" /> What&apos;s your goal?
              </label>
              <textarea
                className="pm-input resize-none h-28"
                placeholder="e.g. Build and deploy ML models for real-world applications, pass ML interviews..."
                value={form.goal}
                onChange={e => setForm({ ...form, goal: e.target.value })}
              />
            </div>

            <div>
              <label className="text-sm text-gray-400 mb-3 block">Your experience level</label>
              <div className="grid grid-cols-3 gap-3">
                {EXPERIENCE_LEVELS.map(level => (
                  <button key={level.value}
                    onClick={() => setForm({ ...form, experience_level: level.value })}
                    className={`p-4 rounded-xl border text-left transition-all ${
                      form.experience_level === level.value
                        ? 'bg-pm-cyan/10 border-pm-cyan/40 text-white'
                        : 'border-pm-border text-gray-400 hover:border-pm-muted'
                    }`}>
                    <div className="text-2xl mb-2">{level.emoji}</div>
                    <div className="font-medium text-sm">{level.label}</div>
                    <div className="text-xs opacity-70 mt-0.5">{level.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => setStep(2)}
              disabled={!form.skill.trim() || !form.goal.trim()}
              className="pm-btn-primary w-full flex items-center justify-center gap-2">
              Continue <ChevronRight className="w-4 h-4" />
            </button>
          </motion.div>
        )}

        {/* Step 2: Duration & Hours */}
        {step === 2 && (
          <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
            className="space-y-6">
            <div className="glass-card p-4 flex items-center gap-3">
              <BookOpen className="w-5 h-5 text-pm-cyan" />
              <div>
                <p className="font-medium text-white">{form.skill}</p>
                <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{form.goal}</p>
              </div>
            </div>

            <div>
              <label className="text-sm text-gray-400 mb-3 block flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> Roadmap duration (weeks)
              </label>
              <div className="flex gap-2 flex-wrap">
                {DURATION_OPTIONS.map(w => (
                  <button key={w}
                    onClick={() => setForm({ ...form, duration_weeks: w })}
                    className={`px-5 py-2.5 rounded-lg border font-medium text-sm transition-all ${
                      form.duration_weeks === w
                        ? 'bg-pm-cyan/15 border-pm-cyan/40 text-pm-cyan'
                        : 'border-pm-border text-gray-400 hover:border-pm-muted hover:text-white'
                    }`}>
                    {w}w
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm text-gray-400 mb-3 block">Daily study time (hours)</label>
              <div className="flex gap-2 flex-wrap">
                {HOURS_OPTIONS.map(h => (
                  <button key={h}
                    onClick={() => setForm({ ...form, daily_hours: h })}
                    className={`px-5 py-2.5 rounded-lg border font-medium text-sm transition-all ${
                      form.daily_hours === h
                        ? 'bg-pm-violet/15 border-pm-violet/40 text-pm-violet'
                        : 'border-pm-border text-gray-400 hover:border-pm-muted hover:text-white'
                    }`}>
                    {h}h
                  </button>
                ))}
              </div>
            </div>

            {/* Summary */}
            <div className="glass-card p-4 border-pm-cyan/20">
              <p className="text-xs text-gray-400 mb-2">Roadmap Summary</p>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-gray-500">Skill:</span> <span className="text-white">{form.skill}</span></div>
                <div><span className="text-gray-500">Level:</span> <span className="text-white capitalize">{form.experience_level}</span></div>
                <div><span className="text-gray-500">Duration:</span> <span className="text-pm-cyan font-medium">{form.duration_weeks} weeks</span></div>
                <div><span className="text-gray-500">Daily:</span> <span className="text-pm-violet font-medium">{form.daily_hours}h/day</span></div>
                <div><span className="text-gray-500">Total hours:</span> <span className="text-white">{Math.round(form.duration_weeks * 7 * form.daily_hours)}h</span></div>
              </div>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-red-400 text-sm">{error}</div>
            )}

            <div className="flex gap-3">
              <button onClick={() => setStep(1)} className="pm-btn-secondary flex-1">Back</button>
              <button onClick={handleGenerate} className="pm-btn-primary flex-1 flex items-center justify-center gap-2">
                <Sparkles className="w-4 h-4" /> Generate Roadmap
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
