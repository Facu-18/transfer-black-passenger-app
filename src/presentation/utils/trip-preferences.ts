import { MessageCircle, PawPrint, Snowflake, Venus, VolumeX, type LucideIcon } from 'lucide-react-native';

import type { TripPreferenceCode } from '@/infrastructure/interfaces/auth';

export interface TripPreferenceInfo {
  label: string;
  icon: LucideIcon;
  /** Aclaracion corta bajo el nombre, cuando la preferencia cambia algo que el pasajero tiene que saber. */
  description?: string;
}

/** Catalogo de preferencias (texto e icono de cada codigo). Los codigos son los del backend. */
export const TRIP_PREFERENCE_INFO: Record<TripPreferenceCode, TripPreferenceInfo> = {
  female_driver: {
    label: 'Chofer mujer',
    icon: Venus,
    description: 'Solo te asignamos choferes mujeres verificadas. Puede tardar más en encontrar chofer.',
  },
  air_conditioning: { label: 'Aire acondicionado', icon: Snowflake },
  pet: { label: 'Viajo con mascota', icon: PawPrint },
  chatty: { label: 'Me gusta charlar', icon: MessageCircle },
  quiet: { label: 'Viaje en silencio', icon: VolumeX },
};

/** Las que se prenden y apagan solas; charla y silencio se eligen juntas en una sola opcion. */
export const SWITCH_PREFERENCES = ['female_driver', 'air_conditioning', 'pet'] as const satisfies readonly TripPreferenceCode[];

/**
 * "Chofer mujer" es solo para pasajeras: el backend rechaza `female_driver` de una
 * cuenta con otro genero (o sin genero) y no la devuelve en `GET /users/me`.
 */
export function canRequestFemaleDriver(gender: string | null | undefined): boolean {
  return gender === 'FEMENINO';
}

/** Las opciones que se muestran segun el genero de la cuenta. */
export function switchPreferencesFor(gender: string | null | undefined): TripPreferenceCode[] {
  return SWITCH_PREFERENCES.filter((code) => code !== 'female_driver' || canRequestFemaleDriver(gender));
}

export type ConversationPreference = 'any' | 'chatty' | 'quiet';

export const CONVERSATION_OPTIONS: { value: ConversationPreference; label: string }[] = [
  { value: 'any', label: 'Indistinto' },
  { value: 'chatty', label: TRIP_PREFERENCE_INFO.chatty.label },
  { value: 'quiet', label: TRIP_PREFERENCE_INFO.quiet.label },
];

export function getConversationPreference(preferences: TripPreferenceCode[]): ConversationPreference {
  if (preferences.includes('chatty')) return 'chatty';
  if (preferences.includes('quiet')) return 'quiet';
  return 'any';
}

/** Lista nueva con la charla elegida: saca las dos y agrega, como mucho, una. */
export function withConversationPreference(
  preferences: TripPreferenceCode[],
  value: ConversationPreference,
): TripPreferenceCode[] {
  const rest = preferences.filter((code) => code !== 'chatty' && code !== 'quiet');
  return value === 'any' ? rest : [...rest, value];
}

export function withPreferenceToggled(
  preferences: TripPreferenceCode[],
  code: TripPreferenceCode,
  enabled: boolean,
): TripPreferenceCode[] {
  const rest = preferences.filter((current) => current !== code);
  return enabled ? [...rest, code] : rest;
}

/** Resumen para la fila de Mi cuenta: los nombres de las activas, o "Ninguna". */
export function summarizeTripPreferences(preferences: TripPreferenceCode[]): string {
  if (preferences.length === 0) return 'Ninguna';
  return preferences.map((code) => TRIP_PREFERENCE_INFO[code].label).join(', ');
}
