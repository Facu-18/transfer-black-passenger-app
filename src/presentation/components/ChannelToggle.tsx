import { Mail, Smartphone } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Typography } from '@/presentation/components/Typography';
import { colors } from '@/presentation/theme/colors';

export type ContactChannel = 'email' | 'phone';

interface ChannelToggleProps {
  value: ContactChannel;
  onChange: (channel: ContactChannel) => void;
  /** Texto de cada opcion; por defecto "Correo" y "Celular". */
  labels?: Partial<Record<ContactChannel, string>>;
  disabled?: boolean;
}

const OPTIONS = [
  { channel: 'email', icon: Mail, label: 'Correo' },
  { channel: 'phone', icon: Smartphone, label: 'Celular' },
] as const;

/**
 * Pastilla segmentada Correo / Celular (rediseno 02.1 y 03.1): la opcion activa
 * lleva borde dorado. La comparten el login y la verificacion del registro.
 */
export function ChannelToggle({ value, onChange, labels, disabled = false }: ChannelToggleProps) {
  return (
    <View accessibilityRole="radiogroup" className="flex-row gap-1 rounded-full border border-charcoal bg-surface p-1">
      {OPTIONS.map(({ channel, icon: Icon, label }) => {
        const selected = value === channel;
        return (
          <Pressable
            key={channel}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected, disabled }}
            disabled={disabled}
            onPress={() => onChange(channel)}
            className={`min-h-12 flex-1 flex-row items-center justify-center gap-2 rounded-full px-3 ${
              selected ? 'border border-gold bg-field' : 'active:opacity-80'
            }`}
          >
            <Icon size={18} color={selected ? colors.gold : colors.ash} />
            <Typography weight="semibold" tone={selected ? 'accent' : 'secondary'}>
              {labels?.[channel] ?? label}
            </Typography>
          </Pressable>
        );
      })}
    </View>
  );
}
