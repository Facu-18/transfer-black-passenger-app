import { Clock, Coins, Route } from 'lucide-react-native';
import { View } from 'react-native';

import type { FareOption } from '@/infrastructure/interfaces/trips';

import { colors } from '@/presentation/theme/colors';
import { tollIncludedLabel } from '@/presentation/utils/toll-copy';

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
 * cambia es el recorrido, por eso cada una muestra en cuanto llega y los km de
 * su propia ruta. El backend no manda el
 * auto de la categoria ni cuanto tarda el chofer en llegar. El peaje es el de
 * la ruta de esta tarifa, ya esta dentro del precio y va debajo del nombre.
 */
export function QuoteFareCard({ option, selected, stopsCount, onPress }: QuoteFareCardProps) {
  const arrival = `Llegás al destino en ${option.route.durationMinutes} min`;
  const distance = `${kmFormatter.format(option.route.distanceKm)} km`;
  const stops = stopsCount > 0 ? `${stopsCount} ${stopsCount === 1 ? 'parada' : 'paradas'}` : null;
  const tolls = tollIncludedLabel(option.tolls);

  return (
    <MotionPressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${option.name}, ${option.formattedTotal}, ${arrival}, ${distance} de recorrido, ${tolls ? `${tolls}, ` : ''}tarifa fija`}
      onPress={onPress}
      className="min-h-[74px] justify-center gap-1.5 overflow-hidden rounded-[17px] px-4 py-3.5 active:opacity-90"
      style={selected ? { elevation: 4, shadowColor: colors.gold, shadowOpacity: 0.28, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } } : undefined}
    >
      <VisualGradient tone={selected ? 'electrum' : 'rhodium'} />

      <View className="flex-row items-center justify-between gap-3">
        <Typography variant="h3" tone="inverse" numberOfLines={1} className="shrink">
          {option.name}
        </Typography>
        <Typography variant="h2" tone="inverse">
          {option.formattedTotal}
        </Typography>
      </View>

      {tolls ? (
        <View className="flex-row items-center gap-1.5">
          <Coins size={14} strokeWidth={2.25} color={colors.obsidian} />
          <Typography variant="caption" weight="semibold" tone="inverse" className="shrink">
            {tolls}
          </Typography>
        </View>
      ) : null}

      <View className="flex-row items-center justify-between gap-3">
        <View className="shrink flex-row items-center gap-1.5">
          <Clock size={14} strokeWidth={2.25} color={colors.obsidian} />
          <Typography variant="body" weight="semibold" tone="inverse" className="shrink">
            {arrival}
          </Typography>
        </View>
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
