import type { User } from "@/types/users.types";
import type { AttendanceRecord } from "@/types/attendance.types";

export type Checkpoint = "Start" | "Middle" | "End";
export type MatchStatus = "Not yet" | "In progress" | "Played";

export type AttendanceWindow = {
  opens: number;
  closes: number;
};

export type MatchWindows = {
  start: AttendanceWindow;
  middle: AttendanceWindow;
  end: AttendanceWindow;
};

export type Match = {
  id: number;
  opponent: string;
  status: MatchStatus;
  date: string;
  start_time: string;
  end_time: string;
  latitude: number;
  longitude: number;
  zone_radius_meters: number;
  attendance_buffer_minutes: number;
  manager: User | null;
  players: User[];
  windows: MatchWindows;
  created_at: string;
};

export type PlayerMatch = {
  match: Match;
  attendance: {
    start: AttendanceRecord | null;
    middle: AttendanceRecord | null;
    end: AttendanceRecord | null;
  };
};

export type MatchPayload = {
  opponent: string;
  date: string;
  start_time: string;
  end_time: string;
  latitude: number;
  longitude: number;
  manager_id: number | null;
};

export type MatchSortField =
  | "opponent"
  | "status"
  | "date"
  | "manager"
  | "players";
export type MatchSortDirection = "asc" | "desc";

export type MatchQuery = {
  search?: string;
  date_from?: string;
  date_to?: string;
  manager_id?: number | null;
  created_by_user_id?: number;
  min_players?: number | null;
  max_players?: number | null;
  sort_by?: MatchSortField;
  sort_dir?: MatchSortDirection;
};

export type QrResponse = {
  qr_token: string;
  checkpoint: Checkpoint;
  expires_at: string;
};
