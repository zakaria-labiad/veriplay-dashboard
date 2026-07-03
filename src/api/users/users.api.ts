import { apiRequest } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import type {
  User,
  UserCreatePayload,
  UserPasswordResetPayload,
  UserQuery,
  UserUpdatePayload
} from "@/types/users.types";

function withQuery(path: string, query: UserQuery = {}) {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });
  const queryString = params.toString();
  return queryString ? `${path}?${queryString}` : path;
}

export const usersApi = {
  list(query?: UserQuery): Promise<User[]> {
    return apiRequest<User[]>(withQuery(endpoints.users.list, query));
  },

  listPlayers(): Promise<User[]> {
    return apiRequest<User[]>(endpoints.users.players);
  },

  get(userId: number): Promise<User> {
    return apiRequest<User>(endpoints.users.byId(userId));
  },

  create(payload: UserCreatePayload): Promise<User> {
    return apiRequest<User>(endpoints.users.list, {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },

  update(userId: number, payload: UserUpdatePayload): Promise<User> {
    return apiRequest<User>(endpoints.users.byId(userId), {
      method: "PATCH",
      body: JSON.stringify(payload)
    });
  },

  replacePhoto(userId: number, photo: File): Promise<User> {
    const body = new FormData();
    body.set("photo", photo);
    return apiRequest<User>(endpoints.users.photo(userId), {
      method: "PUT",
      body
    });
  },

  resetPassword(userId: number, payload: UserPasswordResetPayload): Promise<void> {
    return apiRequest<void>(endpoints.users.resetPassword(userId), {
      method: "POST",
      body: JSON.stringify(payload)
    });
  },

  delete(userId: number): Promise<void> {
    return apiRequest<void>(endpoints.users.byId(userId), {
      method: "DELETE"
    });
  },

  restore(userId: number): Promise<User> {
    return apiRequest<User>(endpoints.users.restore(userId), {
      method: "POST"
    });
  }
};
