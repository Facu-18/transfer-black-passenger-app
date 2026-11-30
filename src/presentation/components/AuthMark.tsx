import { Image, View } from 'react-native';

export const AUTH_ISOTYPE = require('../../../assets/images/figma-auth-isotipo.png');

export function AuthMark({ size = 72 }: { size?: number }) {
  return (
    <View
      className="items-center justify-center border border-gold/40 bg-obsidian"
      style={{ width: size, height: size, borderRadius: size * 0.27 }}
    >
      <Image source={AUTH_ISOTYPE} accessibilityRole="image" accessibilityLabel="Sello de Transfer Black"
        resizeMode="contain" style={{ width: size * 0.82, height: size * 0.82 }} />
    </View>
  );
}
