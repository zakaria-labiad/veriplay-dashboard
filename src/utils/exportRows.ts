import type { Match } from "@/types/matches.types";
import type { User } from "@/types/users.types";
import type { CsvRow } from "@/utils/csvExport";
import { formatDate, formatMatchTime } from "@/utils/date";
import { getMatchStatus } from "@/utils/matchStatus";
import { formatPhoneNumber } from "@/utils/phone";

export function toUserExportRow(user: User): CsvRow {
  return {
    id: user.id,
    name: user.full_name,
    email: user.email,
    phone_number: user.phone_number ? formatPhoneNumber(user.phone_number) : "",
    address: user.address ?? "",
    role: user.role.name,
    status: user.is_active ? "Active" : "Inactive"
  };
}

export function toMatchExportRow(match: Match): CsvRow {
  return {
    id: match.id,
    opponent: match.opponent,
    status: getMatchStatus(match),
    date: formatDate(match.date),
    start_time: formatMatchTime(match.start_time),
    end_time: formatMatchTime(match.end_time),
    manager: match.manager?.full_name ?? "Unassigned",
    players_count: match.players.length,
    players: match.players.map((player) => player.full_name).join("; "),
    latitude: match.latitude,
    longitude: match.longitude,
    zone_radius_meters: match.zone_radius_meters,
    attendance_buffer_minutes: match.attendance_buffer_minutes,
    start_window_minutes: `${match.windows.start.opens}-${match.windows.start.closes}`,
    middle_window_minutes: `${match.windows.middle.opens}-${match.windows.middle.closes}`,
    end_window_minutes: `${match.windows.end.opens}-${match.windows.end.closes}`
  };
}
