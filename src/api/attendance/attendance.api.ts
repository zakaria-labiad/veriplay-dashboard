import { apiRequest } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import type { AttendanceRecord, AttendanceSummary, ReviewStatus } from "@/types/attendance.types";

export const attendanceApi = {
  list(query?: { reviewed_by_user_id?: number }): Promise<AttendanceRecord[]> {
    const params = new URLSearchParams();
    if (query?.reviewed_by_user_id !== undefined) {
      params.set("reviewed_by_user_id", String(query.reviewed_by_user_id));
    }
    const queryString = params.toString();
    return apiRequest<AttendanceRecord[]>(
      queryString ? `${endpoints.attendance.list}?${queryString}` : endpoints.attendance.list
    );
  },

  listForMatch(matchId: number): Promise<AttendanceSummary[]> {
    return apiRequest<AttendanceSummary[]>(endpoints.attendance.forMatch(matchId));
  },

  confirm(payload: {
    qrToken: string;
    latitude: number;
    longitude: number;
    photo: File;
  }): Promise<AttendanceRecord> {
    const formData = new FormData();
    formData.set("qr_token", payload.qrToken);
    formData.set("latitude", String(payload.latitude));
    formData.set("longitude", String(payload.longitude));
    formData.set("photo", payload.photo);
    return apiRequest<AttendanceRecord>(endpoints.attendance.confirm, {
      method: "POST",
      body: formData
    });
  },

  review(
    attendanceId: number,
    payload: { review_status: ReviewStatus; review_note: string | null }
  ): Promise<AttendanceRecord> {
    return apiRequest<AttendanceRecord>(endpoints.attendance.review(attendanceId), {
      method: "PATCH",
      body: JSON.stringify(payload)
    });
  },

  void(attendanceId: number, reason: string): Promise<AttendanceRecord> {
    return apiRequest<AttendanceRecord>(endpoints.attendance.void(attendanceId), {
      method: "POST",
      body: JSON.stringify({ reason })
    });
  }
};
