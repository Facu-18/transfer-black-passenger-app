// Contrato de `/api/v1/users/me/avatar/*` (foto de perfil en S3 con URL prefirmada).

/** Formatos que acepta el backend para la foto de perfil. */
export const AVATAR_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export type AvatarMimeType = (typeof AVATAR_MIME_TYPES)[number];

/** Tope del backend para la foto (5 MB). */
export const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

/** Cuerpo de `POST /users/me/avatar/upload-url`. */
export interface AvatarUploadUrlRequest {
  content_type: AvatarMimeType;
  content_length?: number;
}

/** Respuesta de `POST /users/me/avatar/upload-url`: a donde subir el archivo con un PUT. */
export interface AvatarUploadUrlResponse {
  key: string;
  upload_url: string;
  method: 'PUT';
  headers: Record<string, string>;
  expires_in: number;
  expires_at: string;
  max_bytes: number;
}
