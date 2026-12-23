import { Mail, Smartphone, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { Typography } from '@/presentation/components/Typography';
import { colors } from '@/presentation/theme/colors';

export type ContactChannel = 'email' | 'phone';

interface ChannelToggleProps {
  value: ContactChannel;
  onChange: (channel: ContactChannel) => void;
  /** Texto e icono de la opcion del celular: "Celular" en el login, "SMS" al verificar. */
  phoneLabel?: string;
  phoneIcon?: LucideIcon;
  disabled?: boolean;
}

/** Hueco entre la pastilla de afuera y la opcion activa (Figma: 3 px + 1 de borde). */
const INSET = 3;

/**
 * Pastilla segmentada Correo / Celular (rediseno 02 y 03): la opcion activa es
 * una pastilla con borde dorado que se desliza de un lado al otro, en vez de
 * saltar, para que el cambio de formulario no sea brusco.
 */
export function ChannelToggle({
  value,
  onChange,
  phoneLabel = 'Celular',
  phoneIcon = Smartphone,
  disabled = false,
}: ChannelToggleProps) {
  const reduceMotion = useReducedMotion();
  const [trackWidth, setTrackWidth] = useState(0);
  const position = useSharedValue(value === 'phone' ? 1 : 0);
  const half = Math.max(0, (trackWidth - INSET * 2) / 2);

  useEffect(() => {
    const target = value === 'phone' ? 1 : 0;
    position.value = reduceMotion ? target : withTiming(target, { duration: 260, easing: Easing.out(Easing.cubic) });
  }, [position, reduceMotion, value]);

  const thumbStyle = useAnimatedStyle(() => ({
    width: half,
    transform: [{ translateX: position.value * half }],
  }));

  const options: { channel: ContactChannel; icon: LucideIcon; label: string }[] = [
    { channel: 'email', icon: Mail, label: 'Correo' },
    { channel: 'phone', icon: phoneIcon, label: phoneLabel },
  ];

  return (
    <View
      accessibilityRole="radiogroup"
      onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
      className="h-[54px] flex-row rounded-full border border-charcoal bg-surface"
      style={{ padding: INSET }}
    >
      {trackWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          className="absolute bottom-[3px] left-[3px] top-[3px] rounded-full border border-gold bg-field"
          style={[
            thumbStyle,
            { shadowColor: colors.gold, shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
          ]}
        />
      ) : null}

      {options.map(({ channel, icon: Icon, label }) => {
        const selected = value === channel;
        return (
          <Pressable
            key={channel}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(channel)}
            className="flex-1 flex-row items-center justify-center gap-2 rounded-full"
          >
            <Icon size={18} color={selected ? colors.gold : colors.ash} />
            <Typography weight="semibold" tone={selected ? 'accent' : 'secondary'}>
              {label}
            </Typography>
          </Pressable>
        );
      })}
    </View>
  );
}
