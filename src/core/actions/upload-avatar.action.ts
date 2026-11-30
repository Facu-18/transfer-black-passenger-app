import { ApiRequestError, CONNECTION_ERROR_CODES } from '@/core/api/api-request-error';
import { transferBlackApi } from '@/core/api/transfer-black-api';
import type { ApiDataResponse } from '@/infrastructure/interfaces/api-responses';
import type { AuthUser } from '@/infrastructure/interfaces/auth';
import {
  AVATAR_MIME_TYPES,
  MAX_AVATAR_BYTES,
  type AvatarMimeType,
  type AvatarUploadUrlRequest,
  type AvatarUploadUrlResponse,
} from '@/infrastructure/interfaces/avatar-api';
import type { CurrentUserResponse } from '@/infrastructure/interfaces/user-api';
import { UserMapper } from '@/infrastructure/mappers/user.mapper';

/** Errores propios de la subida, que no vienen del backend. */
export const AVATAR_ERROR_CODES = {
  INVALID_TYPE: 'AVATAR_INVALID_TYPE',
  TOO_LARGE: 'AVATAR_TOO_LARGE',
  LOCAL_READ: 'AVATAR_LOCAL_READ_ERROR',
  STORAGE_REJECTED: 'AVATAR_STORAGE_REJECTED',
} as const;

export interface AvatarFile {
  uri: string;
  mimeType?: string | null;
  fileSize?: number | null;
}

const EXTENSION_TO_MIME: Record<string, AvatarMimeType> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

/** Tipo de la imagen elegida, normalizado a los que acepta el backend; `null` si no se admite. */
export function resolveAvatarMimeType(mimeType: string | null | undefined, uri: string): AvatarMimeType | null {
  if (mimeType) {
    const normalized = mimeType.split(';')[0]!.trim().toLowerCase();
    const mapped = normalized === 'image/jpg' || normalized === 'image/pjpeg' ? 'image/jpeg' : normalized;
    return (AVATAR_MIME_TYPES as readonly string[]).includes(mapped) ? (mapped as AvatarMimeType) : null;
  }
  const extension = uri.split('?')[0]!.split('#')[0]!.split('.').pop()?.toLowerCase() ?? '';
  return EXTENSION_TO_MIME[extension] ?? null;
}

/**
 * Sube la foto de perfil como la app del chofer: el backend firma una URL de
 * S3, el archivo va directo a S3 con un PUT (sin pasar por el backend ni
 * llevar el token) y despues se confirma para que el perfil la tome.
 */
export async function uploadAvatarAction(file: AvatarFile): Promise<AuthUser> {
  const contentType = resolveAvatarMimeType(file.mimeType, file.uri);
  if (!contentType) {
    throw new ApiRequestError(400, AVATAR_ERROR_CODES.INVALID_TYPE, 'Formato de imagen no permitido.');
  }
  if (file.fileSize && file.fileSize > MAX_AVATAR_BYTES) {
    throw new ApiRequestError(413, AVATAR_ERROR_CODES.TOO_LARGE, 'La imagen supera los 5 MB.');
  }

  const request: AvatarUploadUrlRequest = file.fileSize
    ? { content_type: contentType, content_length: file.fileSize }
    : { content_type: contentType };
  const { data: presigned } = await transferBlackApi.post<ApiDataResponse<AvatarUploadUrlResponse>>(
    '/users/me/avatar/upload-url',
    request,
  );

  let body: ArrayBuffer;
  try {
    body = await (await fetch(file.uri)).arrayBuffer();
  } catch {
    throw new ApiRequestError(null, AVATAR_ERROR_CODES.LOCAL_READ, 'No se pudo leer la imagen.');
  }
  if (body.byteLength > MAX_AVATAR_BYTES) {
    throw new ApiRequestError(413, AVATAR_ERROR_CODES.TOO_LARGE, 'La imagen supera los 5 MB.');
  }

  let storageResponse: Response;
  try {
    storageResponse = await fetch(presigned.data.upload_url, {
      method: 'PUT',
      // La firma exige exactamente estos headers (el Content-Type firmado).
      headers: { 'Content-Type': contentType, ...presigned.data.headers },
      body,
    });
  } catch {
    throw new ApiRequestError(null, CONNECTION_ERROR_CODES.NETWORK, 'Sin conexión al subir la imagen.');
  }
  if (!storageResponse.ok) {
    throw new ApiRequestError(
      storageResponse.status,
      AVATAR_ERROR_CODES.STORAGE_REJECTED,
      'El almacenamiento rechazó la imagen.',
    );
  }

  const { data } = await transferBlackApi.post<ApiDataResponse<CurrentUserResponse>>('/users/me/avatar/confirm', {
    key: presigned.data.key,
  });
  return UserMapper.toAuthUser(data.data);
}

/** Quita la foto de perfil (el backend borra el objeto de S3). */
export async function deleteAvatarAction(): Promise<AuthUser> {
  const { data } = await transferBlackApi.delete<ApiDataResponse<CurrentUserResponse>>('/users/me/avatar');
  return UserMapper.toAuthUser(data.data);
}
