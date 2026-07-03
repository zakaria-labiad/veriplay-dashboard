import type { AttendanceStatus, ReviewStatus } from "@/types/attendance.types";
import type { Checkpoint, MatchStatus } from "@/types/matches.types";

export type AnalyticsDateRange = {
  date_from: string;
  date_to: string;
};

export type DashboardSummary = {
  played_matches: number;
  expected_checkpoints: number;
  submitted_checkpoints: number;
  attendance_completion_rate: number;
  evidence_concerns: number;
  evidence_concern_rate: number;
  pending_reviews: number;
  urgent_reviews: number;
  matches_needing_setup: number;
};

export type MatchCompletion = {
  match_id: number;
  opponent: string;
  date: string;
  manager_name: string | null;
  assigned_players: number;
  start_completed: number;
  middle_completed: number;
  end_completed: number;
  start_rate: number;
  middle_rate: number;
  end_rate: number;
  overall_rate: number;
};

export type ValidationTrend = {
  date: string;
  valid: number;
  suspicious: number;
  rejected: number;
};

export type CheckpointCompletion = {
  checkpoint: Checkpoint;
  expected: number;
  completed: number;
  missing: number;
  completion_rate: number;
};

export type ReviewBreakdown = {
  status: ReviewStatus;
  count: number;
  percentage: number;
};

export type ReviewQueueItem = {
  attendance_id: number;
  player_id: number;
  player_name: string;
  match_id: number;
  opponent: string;
  checkpoint: Checkpoint;
  validation_status: AttendanceStatus;
  timestamp: string;
  calculated_distance: number;
};

export type UpcomingMatch = {
  match_id: number;
  opponent: string;
  date: string;
  start_time: string;
  end_time: string;
  status: MatchStatus;
  manager_id: number | null;
  manager_name: string | null;
  active_players: number;
  readiness_issues: Array<"missing_manager" | "inactive_manager" | "no_active_players">;
};

export type PlayerAttention = {
  player_id: number;
  player_name: string;
  expected_checkpoints: number;
  submitted_checkpoints: number;
  completion_rate: number;
  evidence_concerns: number;
  pending_reviews: number;
  last_attendance_at: string | null;
};

export type AdminDashboardAnalytics = {
  generated_at: string;
  period: AnalyticsDateRange;
  summary: DashboardSummary;
  club_snapshot: {
    active_players: number;
    active_managers: number;
  };
  match_completion: MatchCompletion[];
  validation_trend: ValidationTrend[];
  checkpoint_completion: CheckpointCompletion[];
  review_breakdown: ReviewBreakdown[];
  review_queue: ReviewQueueItem[];
  upcoming_matches: UpcomingMatch[];
  players_needing_attention: PlayerAttention[];
};
