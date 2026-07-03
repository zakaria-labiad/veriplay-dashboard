import { apiRequest } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import type {
  Checkpoint,
  Match,
  MatchPayload,
  MatchQuery,
  PlayerMatch,
  QrResponse
} from "@/types/matches.types";

function withQuery(path: string, query: MatchQuery = {}) {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });
  const queryString = params.toString();
  return queryString ? `${path}?${queryString}` : path;
}

export const matchesApi = {
  list(query?: MatchQuery): Promise<Match[]> {
    return apiRequest<Match[]>(withQuery(endpoints.matches.list, query));
  },

  managerToday(query?: MatchQuery): Promise<Match[]> {
    return apiRequest<Match[]>(withQuery(endpoints.matches.managerToday, query));
  },

  playerToday(query?: MatchQuery): Promise<Match[]> {
    return apiRequest<Match[]>(withQuery(endpoints.matches.playerToday, query));
  },

  forPlayer(playerId: number): Promise<PlayerMatch[]> {
    return apiRequest<PlayerMatch[]>(endpoints.matches.forPlayer(playerId));
  },

  get(matchId: number): Promise<Match> {
    return apiRequest<Match>(endpoints.matches.byId(matchId));
  },

  create(payload: MatchPayload): Promise<Match> {
    return apiRequest<Match>(endpoints.matches.list, {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },

  update(matchId: number, payload: Partial<MatchPayload>): Promise<Match> {
    return apiRequest<Match>(endpoints.matches.byId(matchId), {
      method: "PATCH",
      body: JSON.stringify(payload)
    });
  },

  delete(matchId: number): Promise<void> {
    return apiRequest<void>(endpoints.matches.byId(matchId), {
      method: "DELETE"
    });
  },

  restore(matchId: number): Promise<Match> {
    return apiRequest<Match>(endpoints.matches.restore(matchId), {
      method: "POST"
    });
  },

  assignPlayers(matchId: number, playerIds: number[]): Promise<Match> {
    return apiRequest<Match>(endpoints.matches.players(matchId), {
      method: "PUT",
      body: JSON.stringify({ player_ids: playerIds })
    });
  },

  generateQr(matchId: number, checkpoint: Checkpoint): Promise<QrResponse> {
    return apiRequest<QrResponse>(endpoints.matches.qr(matchId), {
      method: "POST",
      body: JSON.stringify({ checkpoint })
    });
  },

  revokeQr(matchId: number, qrToken: string): Promise<void> {
    return apiRequest<void>(endpoints.matches.revokeQr(matchId), {
      method: "POST",
      body: JSON.stringify({ qr_token: qrToken })
    });
  }
};
