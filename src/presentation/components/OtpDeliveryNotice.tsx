import { Mail, MessageSquareText } from 'lucide-react-native';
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
import { otpDeliveryProgress } from '@/presentation/utils/otp-delivery';

interface OtpDeliveryNoticeProps {
  channel: 'sms' | 'email';
  /** Segundos que faltan para poder reenviar. */
  secondsLeft: number;
  /** Espera completa entre dos envios: la barra se llena al terminar. */
  totalSeconds: number;
}

/**
 * Aviso animado mientras el codigo viaja: el icono late y una barra dorada
 * avanza hasta que se habilita el reenvio. Si el codigo tarda, el usuario ve
 * que el envio sigue en curso en vez de una pantalla quieta.
 */
export function OtpDeliveryNotice({ channel, secondsLeft, totalSeconds }: OtpDeliveryNoticeProps) {
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(0);
  const progress = useSharedValue(otpDeliveryProgress(secondsLeft, totalSeconds));
  const waiting = secondsLeft > 0;

  useEffect(() => {
    if (reduceMotion || !waiting) {
      cancelAnimation(pulse);
      pulse.value = 0;
      return;
    }
    pulse.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.out(Easing.quad) }), -1, false);
    return () => cancelAnimation(pulse);
  }, [pulse, reduceMotion, waiting]);

  useEffect(() => {
    const target = otpDeliveryProgress(secondsLeft, totalSeconds);
    // El contador baja de a un segundo: cada tramo se recorre lineal en ese segundo.
    progress.value = reduceMotion ? target : withTiming(target, { duration: 1000, easing: Easing.linear });
  }, [progress, reduceMotion, secondsLeft, totalSeconds]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: 0.5 * (1 - pulse.value),
    transform: [{ scale: 1 + pulse.value * 0.7 }],
  }));
  const barStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  const Icon = channel === 'sms' ? MessageSquareText : Mail;
  const channelLabel = channel === 'sms' ? 'SMS' : 'correo';

  return (
    <View
      accessibilityLiveRegion="polite"
      className="flex-row items-center gap-3 rounded-2xl border border-gold/30 bg-gold/10 px-4 py-3"
    >
      <View className="h-10 w-10 items-center justify-center">
        <Animated.View style={ringStyle} className="absolute h-10 w-10 rounded-full bg-gold/40" />
        <View className="h-10 w-10 items-center justify-center rounded-full bg-gold/15">
          <Icon size={18} color={colors.gold} />
        </View>
      </View>

      <View className="flex-1 gap-1.5">
        <Typography variant="caption" weight="semibold">
          {waiting ? `Tu código está en camino por ${channelLabel}…` : '¿No te llegó el código?'}
        </Typography>
        <View className="h-1 overflow-hidden rounded-full bg-charcoal">
          <Animated.View style={barStyle} className="h-1 rounded-full bg-gold" />
        </View>
        <Typography variant="caption" tone="secondary">
          {waiting
            ? 'Suele llegar en unos segundos.'
            : channel === 'sms'
              ? 'Revisá el número o pedí uno nuevo.'
              : 'Revisá spam o pedí uno nuevo.'}
        </Typography>
      </View>
    </View>
  );
}
