import { Check, Clock, Route } from 'lucide-react-native';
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
 * plateado. Las dos usan el mismo auto: lo que cambia es el recorrido, por eso
 * cada una muestra en cuanto llega y los km de su propia ruta. El backend no
 * manda el auto de la categoria ni cuanto tarda el chofer en llegar.
 */
export function QuoteFareCard({ option, selected, stopsCount, onPress }: QuoteFareCardProps) {
  const arrival = `Llegás en ${option.route.durationMinutes} min`;
  const distance = `${kmFormatter.format(option.route.distanceKm)} km de recorrido`;
  const stops = stopsCount > 0 ? `${stopsCount} ${stopsCount === 1 ? 'parada' : 'paradas'}` : null;

  return (
    <MotionPressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${option.name}, ${option.formattedTotal}, ${arrival}, ${distance}, tarifa fija`}
      onPress={onPress}
      className="min-h-[74px] flex-row items-center gap-3.5 overflow-hidden rounded-[17px] px-4 py-3.5 active:opacity-90"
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
        <View className="flex-row items-center gap-1.5">
          <Clock size={14} strokeWidth={2.25} color={colors.obsidian} />
          <Typography variant="body" weight="semibold" tone="inverse">
            {arrival}
          </Typography>
        </View>
        <View className="flex-row items-center gap-1.5">
          <Route size={14} strokeWidth={2.25} color={colors.obsidian} />
          <Typography variant="caption" tone="inverse" numberOfLines={1} className="shrink">
            {[distance, stops].filter(Boolean).join(' · ')}
          </Typography>
        </View>
      </View>
    </MotionPressable>
  );
}
