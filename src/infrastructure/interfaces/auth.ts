// Modelos de autenticacion que usa la app.

export type UserRole = 'passenger' | 'driver' | 'admin';
export type Gender = 'MASCULINO' | 'FEMENINO' | 'OTRO';
export type DocumentType = 'DNI' | 'CUIL';
/** Codigos fijos de las preferencias de viaje (se comparten con el backend y las otras apps). */
export const TRIP_PREFERENCE_CODES = ['female_driver', 'air_conditioning', 'pet', 'chatty', 'quiet'] as const;
export type TripPreferenceCode = (typeof TRIP_PREFERENCE_CODES)[number];

export interface AuthUser {
  id: string;
  /** Null en una cuenta que entro con el celular y todavia no cargo su mail. */
  email: string | null;
  emailVerified: boolean;
  /** False en una cuenta creada con el celular: para eliminarla confirma con un codigo por SMS. */
  hasPassword: boolean;
  /** Celular confirmado por SMS: con el, el ingreso por celular y el QR entran a esta cuenta. */
  phoneVerified: boolean;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  avatarUrl: string | null;
  birthDate: string | null;
  gender: Gender | null;
  documentType: DocumentType | null;
  documentNumber: string | null;
  address: string | null;
  ratingAverage: number;
  ratingCount: number;
  profileComplete: boolean;
  /** El pasajero exige su PIN de abordaje fijo en cada viaje. */
  boardingPinEnabled: boolean;
  /** PIN fijo de la cuenta (4 digitos); null hasta activarlo la primera vez. */
  boardingPin: string | null;
  /** Preferencias de viaje de la cuenta; el backend las copia a cada viaje que se confirma. */
  tripPreferences: TripPreferenceCode[];
  roles: UserRole[];
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: Date;
  refreshTokenExpiresAt: Date;
}

/** Token de un solo uso para `POST /auth/reset-password`. Solo vive en memoria. */
export interface ResetPasswordToken {
  token: string;
  expiresAt: Date;
}
