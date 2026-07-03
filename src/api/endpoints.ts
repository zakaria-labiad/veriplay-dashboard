export const endpoints = {
  analytics: {
    adminDashboard: "/analytics/admin-dashboard"
  },
  auth: {
    login: "/auth/login",
    me: "/auth/me"
  },
  users: {
    list: "/users",
    players: "/users/players",
    byId: (userId: number) => `/users/${userId}`,
    photo: (userId: number) => `/users/${userId}/photo`,
    resetPassword: (userId: number) => `/users/${userId}/reset-password`,
    restore: (userId: number) => `/users/${userId}/restore`
  },
  matches: {
    list: "/matches",
    managerToday: "/matches/manager/today",
    playerToday: "/matches/player/today",
    forPlayer: (playerId: number) => `/matches/player/${playerId}`,
    byId: (matchId: number) => `/matches/${matchId}`,
    restore: (matchId: number) => `/matches/${matchId}/restore`,
    players: (matchId: number) => `/matches/${matchId}/players`,
    qr: (matchId: number) => `/matches/${matchId}/qr`,
    revokeQr: (matchId: number) => `/matches/${matchId}/qr/revoke`
  },
  attendance: {
    list: "/attendance",
    forMatch: (matchId: number) => `/attendance/matches/${matchId}`,
    confirm: "/attendance/confirm",
    review: (attendanceId: number) => `/attendance/${attendanceId}/review`,
    void: (attendanceId: number) => `/attendance/${attendanceId}/void`
  }
} as const;
