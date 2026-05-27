export interface User {
  id: number;
  email: string;
  username: string;
  first_name?: string;
  last_name?: string;
  avatar_url?: string;
  is_email_verified: boolean;
  study_hours_per_day: number;
  learning_preferences?: Record<string, unknown>;
  goals?: string;
  xp_points: number;
  level: number;
  current_streak: number;
  longest_streak: number;
  created_at: string;
}

export interface AuthToken {
  access_token: string;
  token_type: string;
  user: User;
}

export type TaskType = 'lesson' | 'project' | 'revision' | 'quiz' | 'practice';
export type RoadmapStatus = 'active' | 'paused' | 'completed' | 'archived';

export interface RoadmapTask {
  id: number;
  title: string;
  description?: string;
  task_type: TaskType;
  order_index: number;
  estimated_minutes: number;
  is_completed: boolean;
  completed_at?: string;
  confidence_level?: number;
  weak_score: number;
  notes?: string;
  scheduled_day?: number;
  next_review_at?: string;
  repeat_interval_days: number;
}

export interface RoadmapTopic {
  id: number;
  title: string;
  description?: string;
  order_index: number;
  estimated_hours: number;
  confidence_target: number;
  is_completed: boolean;
  completion_percentage: number;
  tasks: RoadmapTask[];
}

export interface RoadmapPhase {
  id: number;
  title: string;
  description?: string;
  order_index: number;
  duration_weeks: number;
  milestone?: string;
  dependencies?: string[];
  is_locked: boolean;
  is_completed: boolean;
  completion_percentage: number;
  topics: RoadmapTopic[];
}

export interface Roadmap {
  id: number;
  title: string;
  description?: string;
  skill_area?: string;
  target_goal?: string;
  duration_weeks: number;
  daily_hours: number;
  status: RoadmapStatus;
  completion_percentage: number;
  current_phase_index: number;
  is_ai_generated: boolean;
  execution_strategy?: string;
  portfolio_projects?: string[];
  created_at: string;
  phases: RoadmapPhase[];
}

export interface RoadmapListItem {
  id: number;
  title: string;
  skill_area?: string;
  status: RoadmapStatus;
  completion_percentage: number;
  duration_weeks: number;
  created_at: string;
}

export interface TodayTask {
  task_id: number;
  task_title: string;
  task_type: TaskType;
  topic_title: string;
  phase_title: string;
  roadmap_title: string;
  roadmap_id: number;
  estimated_minutes: number;
  is_completed: boolean;
}

export interface WeeklyData {
  date: string;
  day: string;
  tasks_completed: number;
  study_minutes: number;
  xp_earned: number;
}

export interface DashboardData {
  user_greeting: string;
  streak: number;
  xp_points: number;
  level: number;
  active_roadmaps: number;
  today_tasks_total: number;
  today_tasks_completed: number;
  today_study_minutes: number;
  todays_tasks: TodayTask[];
  recent_achievements: Array<{ title: string; icon: string; earned_at: string }>;
  weekly_progress: WeeklyData[];
}

export interface MentorMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface GenerateRoadmapRequest {
  skill: string;
  goal: string;
  duration_weeks: number;
  daily_hours: number;
  experience_level: string;
  preferences?: Record<string, unknown>;
}
