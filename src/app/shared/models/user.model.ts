export interface UserResult {
  readonly code: string;
  readonly name: string;
  readonly email: string;
}

export interface CreateUserRequest {
  readonly name: string;
  readonly email: string;
}

export interface FindUsersQuery {
  readonly code?: string;
  readonly name?: string;
  readonly email?: string;
  readonly codes?: readonly string[];
}

/**
 * Resposta do login (`POST /api/user/auth/google` ou `/dev`): o usuário e o token de sessão.
 * O token vai em `Authorization: Bearer` em toda chamada à nossa API.
 */
export interface AuthSession {
  readonly user: UserResult;
  readonly accessToken: string;
  readonly tokenType?: string;
  /** ISO 8601. O token vale 30 minutos. */
  readonly expiresAt: string;
}
