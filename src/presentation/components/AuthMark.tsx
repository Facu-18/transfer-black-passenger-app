import { Image } from 'react-native';

/** Insignia de la marca (el icono de la app sin fondo). */
export const AUTH_ISOTYPE = require('../../../assets/images/brand-badge.png');

export function AuthMark({ size = 72 }: { size?: number }) {
  return (
    <Image
      source={AUTH_ISOTYPE}
      accessibilityRole="image"
      accessibilityLabel="Transfer Black"
      resizeMode="contain"
      style={{ width: size, height: size }}
    />
  );
}
