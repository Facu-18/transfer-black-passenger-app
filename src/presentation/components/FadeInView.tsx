import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { cancelAnimation, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useMotionEnabled } from '@/presentation/hooks/useMotionEnabled';

interface FadeInViewProps {
  children: ReactNode;
  /** Desplazamiento inicial en px: positivo entra desde abajo, negativo desde arriba. */
  fromY?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLiveRegion?: 'none' | 'polite' | 'assertive';
}

/**
 * Entrada suave (opacidad + desplazamiento) animando solo estilos.
 *
 * Reemplaza a `entering` de Reanimated: en Android con Fabric, las animaciones
 * de layout de una vista que se vuelve a montar (p. ej. con `key` por estado
 * del viaje) cerraban la app con "The specified child already has a parent".
 */
export function FadeInView({ children, fromY = 12, duration = 220, style, accessibilityLiveRegion }: FadeInViewProps) {
  const motionEnabled = useMotionEnabled();
  const progress = useSharedValue(motionEnabled ? 0 : 1);

  useEffect(() => {
    if (motionEnabled) {
      progress.value = withTiming(1, { duration, reduceMotion: ReduceMotion.Never });
    } else {
      progress.value = 1;
    }
    return () => cancelAnimation(progress);
  }, [duration, motionEnabled, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * fromY }],
  }));

  return (
    <Animated.View style={[style, animatedStyle]} accessibilityLiveRegion={accessibilityLiveRegion}>
      {children}
    </Animated.View>
  );
}
