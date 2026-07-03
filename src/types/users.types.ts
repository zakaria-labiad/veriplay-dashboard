import type { Role, RoleName } from "@/types/auth.types";

export type UserPhoto = {
  uuid: string;
  original_file_name: string;
  mime_type: string;
  size_bytes: number;
  url: string;
};

export type User = {
  id: number;
  email: string;
  full_name: string;
  phone_number?: string | null;
  address?: string | null;
  role: Role;
  is_active: boolean;
  created_at: string;
  photo?: UserPhoto | null;
};

export type UserCreatePayload = {
  email: string;
  full_name: string;
  password: string;
  role_name: RoleName;
  phone_number?: string | null;
  address?: string | null;
  is_active: boolean;
};

export type UserUpdatePayload = {
  full_name?: string;
  role_name?: RoleName;
  phone_number?: string | null;
  address?: string | null;
  is_active?: boolean;
};

export type UserPasswordResetPayload = {
  password: string;
};

export type UserSortField = "full_name" | "email" | "created_at";
export type UserSortDirection = "asc" | "desc";

export type UserQuery = {
  role_name?: RoleName;
  created_by_user_id?: number;
  search?: string;
  is_active?: boolean | null;
  sort_by?: UserSortField;
  sort_dir?: UserSortDirection;
};
