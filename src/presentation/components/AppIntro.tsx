import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { Typography } from '@/presentation/components/Typography';
import { AUTH_ISOTYPE } from './AuthMark';

const ICON_SIZE = 200;
const HALO_SIZE = 150;
const LINE_WIDTH = 72;
const EASE_OUT = Easing.out(Easing.cubic);
// La salida arranca cuando termino la linea dorada bajo la marca.
const EXIT_DELAY = 950;

interface AppIntroProps {
  onFinish: () => void;
}

/**
 * Animacion de apertura sobre la app ya montada (la sesion ya se restauro):
 * el isotipo parte igual que el splash nativo, late con un halo dorado, aparece
 * la marca con una linea que se dibuja desde el centro y todo se desvanece.
 */
export function AppIntro({ onFinish }: AppIntroProps) {
  const reduceMotion = useReducedMotion();

  const iconScale = useSharedValue(1);
  const brandOpacity = useSharedValue(0);
  const brandOffset = useSharedValue(12);
  const overlayOpacity = useSharedValue(1);
  const overlayScale = useSharedValue(1);
  const haloScale = useSharedValue(0.7);
  const haloOpacity = useSharedValue(0);
  const lineScale = useSharedValue(0);

  useEffect(() => {
    const finish = (done?: boolean) => {
      'worklet';
      if (done) runOnJS(onFinish)();
    };

    if (reduceMotion) {
      overlayOpacity.value = withDelay(300, withTiming(0, { duration: 250 }, finish));
      return;
    }

    iconScale.value = withSequence(
      withTiming(1.08, { duration: 300, easing: EASE_OUT }),
      withTiming(1, { duration: 300, easing: Easing.inOut(Easing.cubic) }),
    );
    // Onda dorada que sale del isotipo en el latido.
    haloOpacity.value = withSequence(
      withTiming(0.55, { duration: 200, easing: EASE_OUT }),
      withTiming(0, { duration: 650, easing: Easing.out(Easing.quad) }),
    );
    haloScale.value = withTiming(1.9, { duration: 850, easing: EASE_OUT });
    brandOpacity.value = withDelay(200, withTiming(1, { duration: 400, easing: EASE_OUT }));
    brandOffset.value = withDelay(200, withTiming(0, { duration: 400, easing: EASE_OUT }));
    lineScale.value = withDelay(450, withTiming(1, { duration: 450, easing: Easing.inOut(Easing.cubic) }));
    overlayScale.value = withDelay(EXIT_DELAY, withTiming(1.12, { duration: 350, easing: Easing.in(Easing.cubic) }));
    overlayOpacity.value = withDelay(
      EXIT_DELAY,
      withTiming(0, { duration: 350, easing: Easing.in(Easing.quad) }, finish),
    );
  }, [
    brandOffset,
    brandOpacity,
    haloOpacity,
    haloScale,
    iconScale,
    lineScale,
    onFinish,
    overlayOpacity,
    overlayScale,
    reduceMotion,
  ]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
    transform: [{ scale: overlayScale.value }],
  }));
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: iconScale.value }] }));
  const haloStyle = useAnimatedStyle(() => ({
    opacity: haloOpacity.value,
    transform: [{ scale: haloScale.value }],
  }));
  const lineStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: lineScale.value }] }));
  const brandStyle = useAnimatedStyle(() => ({
    opacity: brandOpacity.value,
    transform: [{ translateY: brandOffset.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="bg-obsidian"
      style={[StyleSheet.absoluteFill, overlayStyle]}
    >
      <View className="flex-1 items-center justify-center">
        <View className="items-center justify-center" style={{ width: ICON_SIZE, height: ICON_SIZE, marginTop: -120 }}>
          <Animated.View
            className="absolute rounded-full border-2 border-gold"
            style={[{ width: HALO_SIZE, height: HALO_SIZE }, haloStyle]}
          />
          <Animated.Image
            source={AUTH_ISOTYPE}
            resizeMode="contain"
            style={[{ width: ICON_SIZE, height: ICON_SIZE }, iconStyle]}
          />
        </View>
      </View>
      <Animated.View
        className="absolute left-0 right-0 items-center gap-4"
        style={[{ top: '56%' }, brandStyle]}
      >
        <Typography variant="h3" tone="accent" className="tracking-[6px]">
          TRANSFER BLACK
        </Typography>
        <Animated.View className="h-px bg-gold" style={[{ width: LINE_WIDTH }, lineStyle]} />
        <Typography variant="caption" tone="secondary" className="uppercase tracking-widest">
          Traslados privados · Córdoba
        </Typography>
      </Animated.View>
    </Animated.View>
  );
}
