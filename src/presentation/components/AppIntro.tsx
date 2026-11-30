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
const EASE_OUT = Easing.out(Easing.cubic);

interface AppIntroProps {
  onFinish: () => void;
}

/**
 * In-app opening overlay. The native splash configuration is unchanged.
 */
export function AppIntro({ onFinish }: AppIntroProps) {
  const reduceMotion = useReducedMotion();

  const iconScale = useSharedValue(1);
  const brandOpacity = useSharedValue(0);
  const brandOffset = useSharedValue(12);
  const overlayOpacity = useSharedValue(1);
  const overlayScale = useSharedValue(1);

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
      withTiming(1, { duration: 250, easing: Easing.inOut(Easing.cubic) }),
    );
    brandOpacity.value = withDelay(150, withTiming(1, { duration: 350, easing: EASE_OUT }));
    brandOffset.value = withDelay(150, withTiming(0, { duration: 350, easing: EASE_OUT }));
    overlayScale.value = withDelay(650, withTiming(1.15, { duration: 350, easing: Easing.in(Easing.cubic) }));
    overlayOpacity.value = withDelay(650, withTiming(0, { duration: 350, easing: Easing.in(Easing.quad) }, finish));
  }, [brandOffset, brandOpacity, iconScale, onFinish, overlayOpacity, overlayScale, reduceMotion]);

  const overlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
    transform: [{ scale: overlayScale.value }],
  }));
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: iconScale.value }] }));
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
        <Animated.Image source={AUTH_ISOTYPE} resizeMode="contain"
          style={[{ width: ICON_SIZE, height: ICON_SIZE, marginTop: -120 }, iconStyle]} />
      </View>
      <Animated.View
        className="absolute left-0 right-0 items-center gap-4"
        style={[{ top: '56%' }, brandStyle]}
      >
        <Typography variant="h3" tone="accent" className="tracking-[6px]">
          TRANSFER BLACK
        </Typography>
        <Typography variant="caption" tone="secondary" className="uppercase tracking-widest">
          Traslados privados · Córdoba
        </Typography>
      </Animated.View>
      <View className="absolute bottom-[9%] left-0 right-0 items-center gap-3">
        <View className="h-0.5 w-28 bg-charcoal"><View className="h-full w-12 bg-gold" /></View>
        <Typography variant="caption" tone="secondary">Preparando tu sesión</Typography>
      </View>
    </Animated.View>
  );
}
