import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { Children, Fragment, isValidElement, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { colors } from '@/presentation/theme/colors';

import { GlassSurface } from './GlassSurface';
import { Typography } from './Typography';

interface MenuRowProps {
  title: string;
  description?: string;
  icon: LucideIcon;
  onPress: () => void;
  /** A la derecha, en lugar de la flecha (un estado, un interruptor). */
  trailing?: ReactNode;
  tone?: 'default' | 'danger';
  loading?: boolean;
}

/**
 * Fila de menu, sin tarjeta: icono en un cuadrado dorado suave, texto y flecha.
 * Las filas se agrupan con `MenuGroup`, que dibuja los separadores.
 */
export function MenuRow({ title, description, icon: Icon, onPress, trailing, tone = 'default', loading = false }: MenuRowProps) {
  const danger = tone === 'danger';
  const color = danger ? colors.danger : colors.gold;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={description}
      accessibilityState={{ busy: loading, disabled: loading }}
      disabled={loading}
      onPress={onPress}
      className="min-h-16 flex-row items-center gap-4 py-3 active:opacity-70"
    >
      <View className={`h-11 w-11 items-center justify-center rounded-2xl ${danger ? 'bg-danger/10' : 'bg-gold/10'}`}>
        <Icon size={20} color={color} />
      </View>
      <View className="flex-1 gap-0.5">
        <Typography variant="bodyLarge" weight="semibold" tone={danger ? 'danger' : 'primary'}>
          {title}
        </Typography>
        {description ? (
          <Typography variant="caption" tone="secondary">
            {description}
          </Typography>
        ) : null}
      </View>
      {loading ? <ActivityIndicator color={color} /> : (trailing ?? <ChevronRight size={20} color={danger ? colors.danger : colors.ash} />)}
    </Pressable>
  );
}

/**
 * Seccion de filas con titulo opcional, sobre una superficie de vidrio como las del resto
 * de la app, y separadores finos entre ellas. Los
 * separadores van a mano: `divide-y` usa selectores de hijos que NativeWind
 * no aplica en nativo.
 */
export function MenuGroup({ title, children }: { title?: string; children: ReactNode }) {
  const rows = Children.toArray(children).filter(isValidElement);

  return (
    <View className="gap-2">
      {title ? (
        <Typography variant="caption" weight="semibold" tone="secondary" className="uppercase tracking-widest">
          {title}
        </Typography>
      ) : null}
      <GlassSurface className="rounded-3xl px-4">
        {rows.map((row, index) => (
          <Fragment key={row.key ?? index}>
            {index > 0 ? <View className="ml-[60px] h-px bg-charcoal" /> : null}
            {row}
          </Fragment>
        ))}
      </GlassSurface>
    </View>
  );
}
