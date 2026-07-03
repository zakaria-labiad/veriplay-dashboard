import type { User } from "@/types/users.types";
import type { Checkpoint } from "@/types/matches.types";

export type AttendanceStatus = "Valid" | "Suspicious" | "Rejected";
export type ReviewStatus = "Pending" | "Approved" | "Rejected";

export type Media = {
  uuid: string;
  original_file_name: string;
  mime_type: string;
  size_bytes: number;
  url: string;
};

export type AttendanceRecord = {
  id: number;
  match_id: number;
  match_opponent: string;
  player: User;
  checkpoint: Checkpoint;
  media: Media | null;
  latitude: number;
  longitude: number;
  calculated_distance: number;
  timestamp: string;
  validation_status: AttendanceStatus;
  rejection_reason: string | null;
  review_status: ReviewStatus;
  review_note: string | null;
  reviewed_at: string | null;
  voided_at: string | null;
  void_reason: string | null;
};

export type AttendanceSummary = {
  player: User;
  start: AttendanceRecord | null;
  middle: AttendanceRecord | null;
  end: AttendanceRecord | null;
};
