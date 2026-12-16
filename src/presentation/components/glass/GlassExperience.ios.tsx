import { requireOptionalNativeModule } from 'expo';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '@/presentation/theme/colors';

import { canUseGlass } from './glassPolicy';

type GlassModule = typeof import('expo-glass-effect');

// Carga perezosa: un binario sin el modulo nativo (un dev client viejo) crashea
// con un import estatico. Expo Go ya lo trae.
let nativeGlass: GlassModule | null = null;
try {
  if (requireOptionalNativeModule('ExpoGlassEffect')) {
    nativeGlass = require('expo-glass-effect') as GlassModule;
  }
} catch {
  nativeGlass = null;
}

function safeCheck(check: (() => boolean) | undefined): boolean {
  try {
    return check?.() === true;
  } catch {
    return false;
  }
}

const liquidGlassAvailable = safeCheck(nativeGlass?.isLiquidGlassAvailable);
const apiAvailable = safeCheck(nativeGlass?.isGlassEffectAPIAvailable);

export interface GlassExperience {
  reduceMotion: boolean;
  reduceTransparency: boolean;
}

// Hasta leer los ajustes reales se asume lo mas conservador: sin animaciones ni vidrio.
const GlassExperienceContext = createContext<GlassExperience>({ reduceMotion: true, reduceTransparency: true });

/** Ajustes de accesibilidad que deciden animaciones y vidrio; va en el layout raiz. */
export function GlassExperienceProvider({ children }: { children: ReactNode }) {
  const [reduceMotion, setReduceMotion] = useState(true);
  const [reduceTransparency, setReduceTransparency] = useState(true);

  useEffect(() => {
    let mounted = true;
    // Si un evento llega antes que la lectura inicial, la lectura vieja no lo pisa.
    let motionEvent = false;
    let transparencyEvent = false;

    const motionSub = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
      motionEvent = true;
      setReduceMotion(value);
    });
    const transparencySub = AccessibilityInfo.addEventListener('reduceTransparencyChanged', (value) => {
      transparencyEvent = true;
      setReduceTransparency(value);
    });

    void AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (mounted && !motionEvent) setReduceMotion(value);
      })
      .catch(() => undefined);
    void AccessibilityInfo.isReduceTransparencyEnabled()
      .then((value) => {
        if (mounted && !transparencyEvent) setReduceTransparency(value);
      })
      .catch(() => undefined);

    return () => {
      mounted = false;
      motionSub.remove();
      transparencySub.remove();
    };
  }, []);

  return (
    <GlassExperienceContext.Provider value={{ reduceMotion, reduceTransparency }}>{children}</GlassExperienceContext.Provider>
  );
}

export function useGlassExperience(): GlassExperience {
  return useContext(GlassExperienceContext);
}

/** Vidrio real disponible ahora mismo (iOS 26 y transparencia permitida). */
export function useCanUseGlass(): boolean {
  const { reduceTransparency } = useGlassExperience();
  return canUseGlass({ nativeAvailable: nativeGlass !== null, liquidGlassAvailable, apiAvailable, reduceTransparency });
}

interface GlassSurfaceProps {
  style?: StyleProp<ViewStyle>;
  /** Color del vidrio; tambien es el fondo opaco cuando no hay vidrio. */
  tint: string;
  /** Fondo cuando no hay vidrio; por defecto, `tint`. */
  fallbackColor?: string;
  /** Sin sombra: para un vidrio dentro de otro (la lupa de la barra). */
  flat?: boolean;
  children?: ReactNode;
}

/**
 * Superficie de Liquid Glass con sombra y borde fino. Sin vidrio disponible
 * se dibuja opaca con el mismo tamano y forma, asi el layout no cambia.
 */
export function GlassSurface({ style, tint, fallbackColor, flat = false, children }: GlassSurfaceProps) {
  const glass = useCanUseGlass();
  const flattened = StyleSheet.flatten(style) ?? {};
  const radii = {
    borderRadius: flattened.borderRadius,
    borderTopLeftRadius: flattened.borderTopLeftRadius,
    borderTopRightRadius: flattened.borderTopRightRadius,
    borderBottomLeftRadius: flattened.borderBottomLeftRadius,
    borderBottomRightRadius: flattened.borderBottomRightRadius,
  };
  const GlassView = nativeGlass?.GlassView;

  return (
    <View style={[flat ? null : styles.shadow, style]}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.border, radii]}>
        {glass && GlassView ? (
          <GlassView glassEffectStyle="regular" tintColor={tint} style={StyleSheet.absoluteFill} />
        ) : (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: fallbackColor ?? tint }]} />
        )}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    shadowColor: colors.obsidian,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
  },
  border: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: `${colors.platinum}29`,
  },
});
