import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

/**
 * Android y web: sin Liquid Glass. Misma API que `GlassExperience.ios.tsx`
 * para que el resto del codigo no distinga plataformas.
 */
export interface GlassExperience {
  reduceMotion: boolean;
  reduceTransparency: boolean;
}

export function GlassExperienceProvider({ children }: { children: ReactNode }) {
  return children;
}

export function useGlassExperience(): GlassExperience {
  return { reduceMotion: true, reduceTransparency: true };
}

export function useCanUseGlass(): boolean {
  return false;
}

interface GlassSurfaceProps {
  style?: StyleProp<ViewStyle>;
  tint: string;
  fallbackColor?: string;
  flat?: boolean;
  children?: ReactNode;
}

export function GlassSurface({ style, tint, fallbackColor, children }: GlassSurfaceProps) {
  return <View style={[style, { backgroundColor: fallbackColor ?? tint }]}>{children}</View>;
}
