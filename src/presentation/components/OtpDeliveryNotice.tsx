import { Mail, MessageCircle } from 'lucide-react-native';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { Typography } from '@/presentation/components/Typography';
import { colors } from '@/presentation/theme/colors';

interface OtpDeliveryNoticeProps {
  channel: 'sms' | 'email';
}

const COPY = {
  sms: { icon: MessageCircle, hint: 'Revisá tus mensajes de texto.' },
  email: { icon: Mail, hint: 'Revisá tu casilla de correo (y el spam).' },
} as const;

/**
 * Aviso de que el codigo ya salio y donde buscarlo. Unica animacion: un halo
 * dorado que late suave detras del icono, para que la pantalla no se vea quieta
 * mientras llega. La cuenta para reenviar vive en "Reenviar codigo en 00:28".
 */
export function OtpDeliveryNotice({ channel }: OtpDeliveryNoticeProps) {
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(0);
  const { icon: Icon, hint } = COPY[channel];

  useEffect(() => {
    if (reduceMotion) return;
    pulse.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }), -1, false);
    return () => cancelAnimation(pulse);
  }, [pulse, reduceMotion]);

  const haloStyle = useAnimatedStyle(() => ({
    opacity: 0.35 * (1 - pulse.value),
    transform: [{ scale: 1 + pulse.value * 0.6 }],
  }));

  return (
    <View
      accessibilityLiveRegion="polite"
      className="flex-row items-center gap-3 rounded-[18px] border border-charcoal bg-surface px-3 py-3"
    >
      <View className="h-10 w-10 items-center justify-center">
        <Animated.View style={haloStyle} className="absolute h-10 w-10 rounded-full bg-gold" />
        <View className="h-10 w-10 items-center justify-center rounded-full bg-field">
          <Icon size={20} color={colors.gold} />
        </View>
      </View>
      <View className="flex-1 gap-0.5">
        <Typography weight="semibold" tone="accent">
          Código enviado
        </Typography>
        <Typography variant="caption" tone="secondary">
          {hint}
        </Typography>
      </View>
    </View>
  );
}
