import { Clock, Route } from 'lucide-react-native';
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
 * Prioridad"): la elegida en metal dorado y la otra en metal plateado; el
 * color es lo que marca la seleccion. Las dos usan el mismo auto: lo que
 * cambia es el recorrido, por eso cada una muestra en cuanto llega (bajo el
 * nombre) y los km de su propia ruta (bajo el precio). El backend no manda el
 * auto de la categoria ni cuanto tarda el chofer en llegar.
 */
export function QuoteFareCard({ option, selected, stopsCount, onPress }: QuoteFareCardProps) {
  const minutes = `${option.route.durationMinutes} min`;
  const arrival = `Llegás al destino en ${minutes}`;
  const distance = `${kmFormatter.format(option.route.distanceKm)} km`;
  const stops = stopsCount > 0 ? `${stopsCount} ${stopsCount === 1 ? 'parada' : 'paradas'}` : null;

  return (
    <MotionPressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${option.name}, ${option.formattedTotal}, ${arrival}, ${distance} de recorrido, tarifa fija`}
      onPress={onPress}
      className="min-h-[74px] flex-row items-center justify-between gap-3 overflow-hidden rounded-[17px] px-4 py-3.5 active:opacity-90"
      style={selected ? { elevation: 4, shadowColor: colors.gold, shadowOpacity: 0.28, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } } : undefined}
    >
      <VisualGradient tone={selected ? 'electrum' : 'rhodium'} />

      <View className="shrink gap-1">
        <Typography variant="h3" tone="inverse" numberOfLines={1}>
          {option.name}
        </Typography>
        {/* Lo que mas importa al elegir: en una pastilla oscura que contrasta con el metal de la tarjeta. */}
        <View className="shrink flex-row items-center gap-1.5 self-start rounded-full bg-obsidian px-2.5 py-1">
          <Clock size={14} strokeWidth={2.5} color={colors.gold} />
          <Typography variant="body" weight="medium" tone="primary" className="shrink">
            Llegás al destino en{' '}
            <Typography variant="body" weight="bold" tone="accent">
              {minutes}
            </Typography>
          </Typography>
        </View>
      </View>

      <View className="items-end gap-1">
        <Typography variant="h2" tone="inverse">
          {option.formattedTotal}
        </Typography>
        <View className="flex-row items-center gap-1.5">
          <Route size={14} strokeWidth={2.25} color={colors.obsidian} />
          <Typography variant="body" weight="semibold" tone="inverse" numberOfLines={1}>
            {[distance, stops].filter(Boolean).join(' · ')}
          </Typography>
        </View>
      </View>
    </MotionPressable>
  );
}
