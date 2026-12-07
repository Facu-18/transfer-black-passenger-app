import { z } from 'zod';

import { COUNTRIES, DEFAULT_COUNTRY_ISO, findCountry } from './countries';

// Utilidades de telefono compartidas entre formularios (registro, perfil,
// ingreso con el celular y pasajero invitado). El backend siempre espera E.164
// (`+`, codigo de pais, sin espacios).

/**
 * Numero de un celular argentino escrito como numero local (codigo de area +
 * numero, sin el `+54 9`), normalizado al E.164 que exige la telefonia movil:
 * `+549` + 10 digitos.
 *
 * Regla, a proposito simple: se descartan espacios, guiones y parentesis; si
 * lo que queda arranca con "0" (prefijo de larga distancia) se saca, y si
 * despues arranca con "15" (prefijo de celular) tambien. Lo que sobra tiene
 * que ser exactamente 10 digitos (codigo de area + numero); si no, no es un
 * celular argentino valido. No cubre el "15" escrito despues del codigo de
 * area (ej. "0351 15 555 0199"): ahi alcanza con escribir el numero sin el 0
 * ni el 15, como lo guarda cualquier agenda moderna.
 */
export function normalizeArgentineMobile(rawLocalNumber: string): string | null {
  let digits = rawLocalNumber.replace(/[\s()-]/g, '');

  // El "+54 9" ya esta fijo en el campo, pero un numero pegado desde la agenda
  // lo puede traer igual: se saca. Ningun codigo de area argentino empieza con
  // "54", asi que no se confunde con un numero local.
  digits = digits.replace(/^\+/, '');
  if (digits.startsWith('549')) {
    digits = digits.slice(3);
  } else if (digits.startsWith('54')) {
    digits = digits.slice(2);
  }

  if (digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  if (digits.startsWith('15')) {
    digits = digits.slice(2);
  }

  return /^\d{10}$/.test(digits) ? `+549${digits}` : null;
}

/** Prefijo fijo que muestran los campos de celular: el usuario escribe solo el numero local. */
export const ARGENTINE_MOBILE_PREFIX = '+54 9';

/** "+549XXXXXXXXXX" -> "XXXXXXXXXX", para prellenar un campo con el prefijo fijo. */
export function toLocalArgentineNumber(phoneE164: string): string {
  return phoneE164.startsWith('+549') ? phoneE164.slice(4) : phoneE164;
}

/**
 * Celular con pais elegible: el formulario guarda el pais (ISO) y el numero tal
 * como se escribe. Argentina mantiene su regla de numero local; para el resto
 * se espera el numero nacional (sin el 0 inicial) y el total en E.164 tiene que
 * tener entre 8 y 15 digitos, igual que el backend.
 */
export interface PhoneValue {
  country: string;
  number: string;
}

export const EMPTY_PHONE: PhoneValue = { country: DEFAULT_COUNTRY_ISO, number: '' };

/** Codigo de pais + numero, sin el "+": de 8 a 15 digitos y sin 0 adelante (E.164). */
const INTERNATIONAL_DIGITS = /^[1-9]\d{7,14}$/;

export function toMobileE164({ country, number }: PhoneValue): string | null {
  const typed = number.trim();
  // Un numero pegado con su "+" manda sobre el pais elegido.
  if (typed.startsWith('+')) {
    const digits = typed.replace(/\D/g, '');
    if (digits.startsWith('54')) {
      return normalizeArgentineMobile(typed);
    }
    return INTERNATIONAL_DIGITS.test(digits) ? `+${digits}` : null;
  }

  if (country === 'AR') {
    return normalizeArgentineMobile(typed);
  }

  const national = typed.replace(/\D/g, '').replace(/^0+/, '');
  const digits = `${findCountry(country).dial}${national}`;
  return national.length >= 4 && INTERNATIONAL_DIGITS.test(digits) ? `+${digits}` : null;
}

/** E.164 -> pais y numero para prellenar el campo. Con prefijo compartido (+1) gana el primero de la lista. */
export function phoneValueFromE164(phoneE164: string | null | undefined): PhoneValue {
  if (!phoneE164) {
    return EMPTY_PHONE;
  }
  if (phoneE164.startsWith('+54')) {
    return { country: 'AR', number: toLocalArgentineNumber(phoneE164) };
  }
  const digits = phoneE164.replace(/\D/g, '');
  // El prefijo mas largo que coincida; con el +1 compartido, Estados Unidos.
  const match = [...COUNTRIES]
    .filter((country) => digits.startsWith(country.dial))
    .sort((a, b) => b.dial.length - a.dial.length || Number(b.iso === 'US') - Number(a.iso === 'US'))[0];
  return match ? { country: match.iso, number: digits.slice(match.dial.length) } : { country: DEFAULT_COUNTRY_ISO, number: phoneE164 };
}

/** Prefijo que muestra el campo: "+54 9" en Argentina (el 9 de celular), "+34" en España. */
export function phonePrefixOf(countryIso: string): string {
  return countryIso === 'AR' ? ARGENTINE_MOBILE_PREFIX : `+${findCountry(countryIso).dial}`;
}

/** Celular para mostrar: "+54 9 3515550199", "+34 612345678". */
export function formatPhone(phoneE164: string): string {
  const { country, number } = phoneValueFromE164(phoneE164);
  return `${phonePrefixOf(country)} ${number}`;
}

export function invalidPhoneMessage(countryIso: string): string {
  return countryIso === 'AR'
    ? 'Ingresá un celular argentino válido, ej. 351 555 0199'
    : 'Ingresá un celular válido: el número con su código de área, sin el 0 inicial';
}

/** Campo de celular con pais: valida y deja el valor en E.164. */
export const mobilePhoneField = z
  .object({ country: z.string(), number: z.string() })
  .transform((value, context) => {
    const phoneE164 = toMobileE164(value);
    if (!phoneE164) {
      context.addIssue({ code: 'custom', message: invalidPhoneMessage(value.country) });
      return z.NEVER;
    }
    return phoneE164;
  });

