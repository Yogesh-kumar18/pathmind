import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

export function getLevelTitle(level: number): string {
  const titles = ['', 'Apprentice', 'Learner', 'Practitioner', 'Expert', 'Master', 'Grandmaster'];
  return titles[Math.min(level, titles.length - 1)] || 'Legend';
}

export function getTaskTypeColor(type: string): string {
  const colors: Record<string, string> = {
    lesson: 'text-pm-cyan border-pm-cyan/30 bg-pm-cyan/10',
    project: 'text-pm-violet border-pm-violet/30 bg-pm-violet/10',
    revision: 'text-pm-amber border-pm-amber/30 bg-pm-amber/10',
    quiz: 'text-pm-emerald border-pm-emerald/30 bg-pm-emerald/10',
    practice: 'text-blue-400 border-blue-400/30 bg-blue-400/10',
  };
  return colors[type] || 'text-gray-400 border-gray-400/30 bg-gray-400/10';
}

export function getTaskTypeIcon(type: string): string {
  const icons: Record<string, string> = {
    lesson: '📖',
    project: '🏗️',
    revision: '🔄',
    quiz: '✅',
    practice: '💪',
  };
  return icons[type] || '📋';
}
