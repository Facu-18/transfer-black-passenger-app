// Contrato de `/api/v1/users/me` tal como lo devuelve el backend (snake_case).

import type { UserRoleResponse } from './auth-api';
import type { DocumentType, Gender } from './auth';

export interface CurrentUserResponse {
  id: string;
  email: string | null;
  email_verified_at: string | null;
  has_password?: boolean;
  status: 'active' | 'blocked' | 'deleted';
  first_name: string | null;
  last_name: string | null;
  phone_number: string | null;
  phone_verified_at: string | null;
  avatar_url: string | null;
  birth_date: string | null;
  age: number | null;
  gender: Gender | null;
  document_type: DocumentType | null;
  document_number: string | null;
  address_text: string | null;
  rating_average: number;
  rating_count: number;
  profile_complete: boolean;
  boarding_pin_enabled?: boolean;
  boarding_pin?: string | null;
  /** Codigos de preferencia; pueden venir codigos que esta version no conoce. */
  trip_preferences?: string[];
  roles: UserRoleResponse[];
}

/** `POST /users/me/email`: carga el mail de la cuenta y manda el PIN. */
export interface SetEmailRequest {
  email: string;
}

/** `POST /users/me/phone/verify`: deja el celular verificado en la cuenta. */
export interface VerifyAccountPhoneRequest {
  phone: string;
  code: string;
}

/** Cuerpo de `PATCH /users/me`: parcial, `null` borra el valor. */
export interface UpdateCurrentUserRequest {
  first_name?: string | null;
  last_name?: string | null;
  phone_number?: string | null;
  avatar_url?: string | null;
  birth_date?: string | null;
  gender?: Gender | null;
  document_type?: DocumentType | null;
  document_number?: string | null;
  address_text?: string | null;
  /** Activa o desactiva el PIN de abordaje fijo; la primera vez el backend lo genera. */
  boarding_pin_enabled?: boolean;
  /** Lista completa de preferencias (reemplaza a la anterior); `chatty` y `quiet` no van juntas. */
  trip_preferences?: string[];
}

/** Cuerpo de `DELETE /users/me`: la contraseña, o el codigo por SMS si la cuenta no tiene. */
export type DeleteAccountRequest = { password: string } | { code: string };

/** `DELETE /users/me` anonimiza la cuenta (no la borra fisicamente): no hay nada mas que confirmar. */
export interface DeleteAccountResponse {
  deleted: true;
}
