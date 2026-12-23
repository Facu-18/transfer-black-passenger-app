// URLs de las paginas legales (landing publica), overrideables por variable de entorno
// para apuntar a otro ambiente sin tocar el codigo.

export const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL ?? 'https://www.transferblackcba.com/terminos';

export const PRIVACY_URL =
  process.env.EXPO_PUBLIC_PRIVACY_URL ?? 'https://www.transferblackcba.com/privacidad';
