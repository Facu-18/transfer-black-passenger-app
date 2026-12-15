import { View } from 'react-native';

import type { FareOption } from '@/infrastructure/interfaces/trips';

import { colors } from '@/presentation/theme/colors';

import { MotionPressable } from './MotionPressable';
import { Typography } from './Typography';
import { VisualGradient } from './VisualGradient';

interface QuoteFareCardProps {
  option: FareOption;
  selected: boolean;
  distanceKm: number;
  durationMinutes: number;
  stopsCount: number;
  onPress: () => void;
}

const kmFormatter = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 });

/**
 * Tarifa de una categoria (Figma, 09 · "Tarifa · Prioridad"): la elegida en
 * metal dorado, el resto apagadas. El backend no manda el auto de la
 * categoria ni cuanto tarda el chofer: se muestra el recorrido cotizado.
 */
export function QuoteFareCard({ option, selected, distanceKm, durationMinutes, stopsCount, onPress }: QuoteFareCardProps) {
  const tone = selected ? 'inverse' : 'primary';
  const detail = [
    `${kmFormatter.format(distanceKm)} km`,
    stopsCount > 0 ? `${stopsCount} ${stopsCount === 1 ? 'parada' : 'paradas'}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <MotionPressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${option.name}, ${option.formattedTotal}, tarifa fija`}
      onPress={onPress}
      className={`gap-2.5 overflow-hidden rounded-[18px] px-[18px] pb-3 pt-4 active:opacity-90 ${
        selected ? '' : 'border border-charcoal'
      }`}
      style={selected ? { elevation: 4, shadowColor: colors.gold, shadowOpacity: 0.28, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } } : undefined}
    >
      <VisualGradient tone={selected ? 'electrum' : 'surface'} />

      <View className="gap-1.5">
        <View className="flex-row items-center justify-between gap-3">
          <Typography variant="h2" tone={tone} numberOfLines={1} className="shrink">
            {option.name}
          </Typography>
          <Typography variant="h2" tone={tone}>
            {option.formattedTotal}
          </Typography>
        </View>
        <Typography variant="caption" tone={selected ? 'inverse' : 'secondary'}>
          {detail}
        </Typography>
      </View>

      <View className={`h-px ${selected ? 'bg-obsidian/20' : 'bg-charcoal'}`} />

      <View className="flex-row items-center justify-between">
        <Typography variant="caption" weight="semibold" tone={selected ? 'inverse' : 'secondary'}>
          Tarifa fija
        </Typography>
        <Typography variant="caption" weight="semibold" tone={selected ? 'inverse' : 'secondary'}>
          Viaje de ~{durationMinutes} min
        </Typography>
      </View>
    </MotionPressable>
  );
}
