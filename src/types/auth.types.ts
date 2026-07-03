export type RoleName = "Admin" | "SubAdmin" | "Manager" | "Player";

export type Role = {
  id: number;
  name: RoleName;
};

export type TokenResponse = {
  access_token: string;
  refresh_token: string;
  token_type: string;
};
