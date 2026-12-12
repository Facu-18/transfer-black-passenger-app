import type { DocumentType, Gender } from '@/infrastructure/interfaces/auth';

/**
 * Aviso de SCRUM-126: el genero se usa para la preferencia "chofer mujer" y para
 * la de los choferes, asi que declarar uno falso tiene consecuencias.
 */
export const GENDER_WARNING =
  'Elegí el género con el que te identificás: lo usamos para las preferencias de viaje tuyas y de los choferes. ' +
  'Declarar un género falso puede llevar a la suspensión de tu cuenta u otras consecuencias, como indican los Términos.';

export interface Choice<T extends string> {
  label: string;
  value: T;
}

export const GENDER_CHOICES: Choice<Gender>[] = [
  { label: 'Masculino', value: 'MASCULINO' },
  { label: 'Femenino', value: 'FEMENINO' },
  { label: 'Otro', value: 'OTRO' },
];

export const DOCUMENT_CHOICES: Choice<DocumentType>[] = [
  { label: 'DNI', value: 'DNI' },
  { label: 'CUIL', value: 'CUIL' },
];

export function genderLabel(gender: Gender | null): string | null {
  return GENDER_CHOICES.find((choice) => choice.value === gender)?.label ?? null;
}

/**
 * Texto de la confirmacion al cambiar un genero ya cargado. "Chofer mujer" es
 * solo para pasajeras: si deja de ser Femenino, el backend la borra.
 */
export function genderChangeMessage(hasFemaleDriver: boolean, nextGender: Gender): string {
  return hasFemaleDriver && nextGender !== 'FEMENINO'
    ? `${GENDER_WARNING}\n\nTambién se va a desactivar tu preferencia Chofer mujer.`
    : GENDER_WARNING;
}

/** "15 de marzo de 1995" para una fecha `AAAA-MM-DD` (al mediodia: sin corrimientos de zona horaria). */
export function formatBirthDate(isoDate: string | null): string | null {
  if (!isoDate) return null;
  const date = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function formatDocument(type: DocumentType | null, number: string | null): string | null {
  if (!number) return null;
  return type ? `${type} ${number}` : number;
}

/** Etiqueta de la direccion: es opcional (el backend no la exige para pedir viajes). */
export const ADDRESS_LABEL = 'Dirección (opcional)';

/** Validaciones de cada dato; las mismas reglas que el formulario completo (`useCompleteProfileForm`). */
export function nameError(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return 'Este campo es obligatorio';
  if (trimmed.length > 100) return 'Máximo 100 caracteres';
  return null;
}

/** Vacia es valida: la direccion es opcional. */
export function addressError(value: string): string | null {
  return value.trim().length > 300 ? 'Máximo 300 caracteres' : null;
}

export function documentNumberError(type: DocumentType, value: string): string | null {
  const trimmed = value.trim();
  if (type === 'DNI') return /^\d{7,8}$/.test(trimmed) ? null : 'El DNI debe tener 7 u 8 dígitos';
  return /^\d{11}$/.test(trimmed) ? null : 'El CUIL debe tener 11 dígitos';
}

export function birthDateError(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Usa el formato AAAA-MM-DD';
  if (value > new Date().toISOString().slice(0, 10)) return 'La fecha no puede ser futura';
  return null;
}
