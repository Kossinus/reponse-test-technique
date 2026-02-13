export interface AuthUser {
  username: string;
}

export interface AuthResult {
  success: boolean;
  user?: AuthUser;
  errorMessage?: string;
}
