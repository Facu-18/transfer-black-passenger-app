import { TRIP_PREFERENCE_CODES, type AuthUser, type TripPreferenceCode } from '../interfaces/auth';
import type { CurrentUserResponse } from '../interfaces/user-api';

/** Se queda solo con los codigos conocidos (y sin repetir): un codigo nuevo del backend no rompe la app. */
/**
 * Solo los codigos conocidos. `female_driver` es solo para pasajeras: aunque un
 * backend anterior lo devuelva, a otra cuenta no se le muestra.
 */
function toTripPreferences(codes: string[] | undefined, gender: string | null): TripPreferenceCode[] {
  const received = new Set(codes ?? []);
  return TRIP_PREFERENCE_CODES.filter(
    (code) => received.has(code) && (code !== 'female_driver' || gender === 'FEMENINO'),
  );
}

export const UserMapper = {
  toAuthUser(user: CurrentUserResponse): AuthUser {
    return {
      id: user.id,
      email: user.email,
      emailVerified: user.email_verified_at !== null,
      phoneVerified: user.phone_verified_at !== null,
      firstName: user.first_name,
      lastName: user.last_name,
      phone: user.phone_number,
      avatarUrl: user.avatar_url,
      birthDate: user.birth_date,
      gender: user.gender,
      documentType: user.document_type,
      documentNumber: user.document_number,
      address: user.address_text,
      ratingAverage: user.rating_average,
      ratingCount: user.rating_count,
      profileComplete: user.profile_complete,
      // Opcional: un backend anterior no lo manda y solo aceptaba la contraseña.
      hasPassword: user.has_password ?? true,
      // Opcionales: un backend anterior al PIN fijo no los manda.
      boardingPinEnabled: user.boarding_pin_enabled ?? false,
      boardingPin: user.boarding_pin ?? null,
      tripPreferences: toTripPreferences(user.trip_preferences, user.gender),
      roles: user.roles,
    };
  },
};
