export interface User {
  id: string;
  reg: string;
  username: string;
}

export interface LoginRequest {
  reg: string;
  username: string;
  password: string;
}

export interface LoginResponse {
  message: string;
  success: string;
  user: User;
}