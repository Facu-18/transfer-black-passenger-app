import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { Typography } from '@/presentation/components/Typography';
import { AUTH_ISOTYPE } from './AuthMark';

const ICON_SIZE = 200;
const LINE_WIDTH = 64;
// Curva estandar de iOS/Material: arranca y frena suave, sin rebote.
const EASE = Easing.bezier(0.4, 0, 0.2, 1);

// Tiempos en ms: la marca aparece, la linea se dibuja, una pausa y la salida.
const BRAND_DELAY = 350;
const BRAND_DURATION = 900;
const LINE_DELAY = 900;
const LINE_DURATION = 900;
const EXIT_DELAY = 2300;
const EXIT_DURATION = 600;

interface AppIntroProps {
  onFinish: () => void;
}

/**
 * Animacion de apertura sobre la app ya montada (la sesion ya se restauro).
 * El isotipo parte igual que el splash nativo y se asienta apenas; la marca
 * aparece despacio, se dibuja una linea dorada bajo el nombre y todo se funde
 * con la app. Sin rebotes ni zoom: lenta y sobria.
 */
export function AppIntro({ onFinish }: AppIntroProps) {
  const reduceMotion = useReducedMotion();

  const iconScale = useSharedValue(1);
  const brandOpacity = useSharedValue(0);
  const brandOffset = useSharedValue(8);
  const lineScale = useSharedValue(0);
  const overlayOpacity = useSharedValue(1);

  useEffect(() => {
    const finish = (done?: boolean) => {
      'worklet';
      if (done) runOnJS(onFinish)();
    };

    if (reduceMotion) {
      overlayOpacity.value = withDelay(300, withTiming(0, { duration: 250 }, finish));
      return;
    }

    // El isotipo se achica apenas mientras entra la marca, para hacerle lugar.
    iconScale.value = withTiming(0.94, { duration: EXIT_DELAY, easing: EASE });
    brandOpacity.value = withDelay(BRAND_DELAY, withTiming(1, { duration: BRAND_DURATION, easing: EASE }));
    brandOffset.value = withDelay(BRAND_DELAY, withTiming(0, { duration: BRAND_DURATION, easing: EASE }));
    lineScale.value = withDelay(LINE_DELAY, withTiming(1, { duration: LINE_DURATION, easing: EASE }));
    overlayOpacity.value = withDelay(EXIT_DELAY, withTiming(0, { duration: EXIT_DURATION, easing: EASE }, finish));
  }, [brandOffset, brandOpacity, iconScale, lineScale, onFinish, overlayOpacity, reduceMotion]);

  const overlayStyle = useAnimatedStyle(() => ({ opacity: overlayOpacity.value }));
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: iconScale.value }] }));
  const brandStyle = useAnimatedStyle(() => ({
    opacity: brandOpacity.value,
    transform: [{ translateY: brandOffset.value }],
  }));
  const lineStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: lineScale.value }] }));

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="bg-obsidian"
      style={[StyleSheet.absoluteFill, overlayStyle]}
    >
      <View className="flex-1 items-center justify-center">
        <Animated.Image
          source={AUTH_ISOTYPE}
          resizeMode="contain"
          style={[{ width: ICON_SIZE, height: ICON_SIZE, marginTop: -120 }, iconStyle]}
        />
      </View>
      <Animated.View className="absolute left-0 right-0 items-center gap-4" style={[{ top: '56%' }, brandStyle]}>
        <Typography variant="h3" tone="accent" className="tracking-[6px]">
          TRANSFER BLACK
        </Typography>
        <Animated.View className="h-px bg-gold/70" style={[{ width: LINE_WIDTH }, lineStyle]} />
        <Typography variant="caption" tone="secondary" className="uppercase tracking-widest">
          Traslados privados · Córdoba
        </Typography>
      </Animated.View>
    </Animated.View>
  );
}
