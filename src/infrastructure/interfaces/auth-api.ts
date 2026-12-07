// Contratos de `/api/v1/auth` tal como los devuelve el backend (snake_case).
// No salen de core/infrastructure: los componentes reciben los modelos de `auth.ts`.

export type UserRoleResponse = 'passenger' | 'driver' | 'admin';

export interface AuthProfileResponse {
  id: string;
  email: string | null;
  email_verified_at: string | null;
  /** Solo lo trae el ingreso por celular (`POST /auth/phone/verify`). */
  phone_verified_at?: string | null;
  status: string;
  first_name: string | null;
  last_name: string | null;
  phone_e164: string | null;
  roles: UserRoleResponse[];
  created_at: string;
}

export interface AuthTokensResponse {
  access_token: string;
  refresh_token: string;
  token_type: 'Bearer';
  /** Segundos de vida del access token. */
  expires_in: number;
  refresh_expires_at: string;
}

export interface RegisterPassengerRequest {
  email: string;
  password: string;
  first_name?: string;
  last_name?: string;
  /** E.164. Si otra cuenta lo tiene verificado: 409 `PHONE_ALREADY_REGISTERED`. */
  phone?: string;
  /** Codigo del SMS ya enviado a `phone` ("Ingresar con mi celular"): la cuenta nace con el celular verificado. */
  phone_code?: string;
}

/** `POST /auth/phone/check`: si el celular esta libre para una cuenta nueva. */
export interface PhoneCheckRequest {
  phone: string;
}

export interface PhoneCheckResponse {
  phone_e164: string;
}

/** `POST /auth/phone/send` y `POST /users/me/phone/send`. */
export interface PhoneSendRequest {
  phone: string;
}

export interface PhoneSendResponse {
  sent: boolean;
  phone_e164: string;
  channel: string;
  /** Segundos de vida del codigo. */
  expires_in: number;
}

/**
 * `POST /auth/phone/verify`. Desde el login nunca se aceptan terminos: sin
 * cuenta para ese celular responde 400 `TERMS_NOT_ACCEPTED` y no crea nada.
 */
export interface PhoneSignInRequest {
  phone: string;
  code: string;
  accepted_terms: false;
}

export interface LoginRequest {
  email: string;
  password: string;
}

/** Respuesta de `POST /auth/register` y de `POST /auth/login`: la sesion ya iniciada. */
export interface AuthSessionResponse {
  profile: AuthProfileResponse;
  tokens: AuthTokensResponse;
}

export interface RefreshSessionRequest {
  refresh_token: string;
}

export interface LogoutRequest {
  refresh_token: string;
}

/** Respuesta de `POST /auth/refresh`: solo tokens, el perfil no cambia. */
export interface RefreshSessionResponse {
  tokens: AuthTokensResponse;
}

export interface VerifyEmailRequest {
  /** El PIN de 6 digitos del correo. Se llama `token` por compatibilidad con el contrato anterior. */
  token: string;
}

export interface VerifyEmailResponse {
  user_id: string;
  email: string;
  email_verified_at: string;
}

/** Detalle de los errores de `POST /auth/verify-email` y `POST /auth/resend-verification`. */
export interface VerificationErrorDetails {
  /** 400 `VERIFICATION_CODE_INVALID`: intentos que le quedan al codigo actual. */
  attempts_remaining?: number;
  /** 429 `VERIFICATION_RECENTLY_SENT`: segundos hasta poder pedir otro correo. */
  retry_in_seconds?: number;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface VerifyResetPasswordRequest {
  email: string;
  /** PIN de 6 digitos. */
  code: string;
}

export interface VerifyResetPasswordResponse {
  /** Token de un solo uso, 10 minutos, para `POST /auth/reset-password`. */
  reset_token: string;
  /** Segundos de vida de `reset_token`. */
  expires_in: number;
}

export interface ResetPasswordRequest {
  reset_token: string;
  new_password: string;
}
