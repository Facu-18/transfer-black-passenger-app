import { Check } from 'lucide-react-native';
import { View } from 'react-native';

import type { FareOption } from '@/infrastructure/interfaces/trips';

import { colors } from '@/presentation/theme/colors';

import { MotionPressable } from './MotionPressable';
import { Typography } from './Typography';
import { VisualGradient } from './VisualGradient';

interface QuoteFareCardProps {
  option: FareOption;
  selected: boolean;
  stopsCount: number;
  onPress: () => void;
}

const kmFormatter = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 });

/**
 * Tarifa de una categoria (Figma, 09 · "Tarifa · Estándar" / "Tarifa ·
 * Prioridad"): la elegida en metal dorado con tilde, la otra en metal
 * plateado. Cada una muestra los km y minutos de su propia ruta: Estandar va
 * por la mas corta en km y Prioridad por la mas rapida. El backend no manda el
 * auto de la categoria ni cuanto tarda el chofer en llegar.
 */
export function QuoteFareCard({ option, selected, stopsCount, onPress }: QuoteFareCardProps) {
  const distance = `${kmFormatter.format(option.route.distanceKm)} km`;
  const duration = `${option.route.durationMinutes} min`;
  const stops = stopsCount > 0 ? `${stopsCount} ${stopsCount === 1 ? 'parada' : 'paradas'}` : null;

  return (
    <MotionPressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${option.name}, ${option.formattedTotal}, ${distance}, ${duration} de viaje, tarifa fija`}
      onPress={onPress}
      className="min-h-[74px] flex-row items-center gap-3.5 overflow-hidden rounded-[17px] px-4 py-3 active:opacity-90"
      style={selected ? { elevation: 4, shadowColor: colors.gold, shadowOpacity: 0.28, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } } : undefined}
    >
      <VisualGradient tone={selected ? 'electrum' : 'rhodium'} />

      <View
        className={`h-5 w-5 items-center justify-center rounded-full ${selected ? 'bg-obsidian' : 'border-[1.5px] border-obsidian'}`}
      >
        {selected ? <Check size={14} strokeWidth={3} color={colors.gold} /> : null}
      </View>

      <View className="flex-1 gap-1">
        <View className="flex-row items-center justify-between gap-3">
          <Typography variant="bodyLarge" weight="semibold" tone="inverse" numberOfLines={1} className="shrink">
            {option.name}
          </Typography>
          <Typography variant="h2" tone="inverse">
            {option.formattedTotal}
          </Typography>
        </View>
        <View className="flex-row items-center justify-between gap-3">
          <Typography variant="caption" tone="inverse" numberOfLines={1} className="shrink">
            {[distance, stops].filter(Boolean).join(' · ')}
          </Typography>
          <Typography variant="caption" weight="semibold" tone="inverse">
            {duration} de viaje
          </Typography>
        </View>
      </View>
    </MotionPressable>
  );
}
