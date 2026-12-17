import { Check, Clock, Route, type LucideIcon } from 'lucide-react-native';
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
  /** Con mas de una tarifa se resalta la ventaja de cada una (minutos o km). */
  compare: boolean;
  onPress: () => void;
}

const kmFormatter = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 });

/** Dato del recorrido en una pastilla; la ventaja de la tarifa va rellena. */
function RouteFact({ icon: Icon, label, emphasized }: { icon: LucideIcon; label: string; emphasized: boolean }) {
  return (
    <View
      className={`flex-row items-center gap-1.5 rounded-full px-2.5 py-1 ${
        emphasized ? 'bg-obsidian' : 'border border-obsidian/25'
      }`}
    >
      <Icon size={14} strokeWidth={2.25} color={emphasized ? colors.gold : colors.obsidian} />
      <Typography variant="caption" weight="semibold" tone={emphasized ? 'accent' : 'inverse'}>
        {label}
      </Typography>
    </View>
  );
}

/**
 * Tarifa de una categoria (Figma, 09 · "Tarifa · Estándar" / "Tarifa ·
 * Prioridad"): la elegida en metal dorado con tilde, la otra en metal
 * plateado. Las dos usan el mismo auto: lo que cambia es el recorrido, por eso
 * los km y los minutos de cada una van en pastillas y se rellena la ventaja
 * (minutos en la mas rapida, km en la mas corta). El backend no manda el auto
 * de la categoria ni cuanto tarda el chofer en llegar.
 */
export function QuoteFareCard({ option, selected, stopsCount, compare, onPress }: QuoteFareCardProps) {
  const distance = `${kmFormatter.format(option.route.distanceKm)} km`;
  const duration = `${option.route.durationMinutes} min`;
  const stops = stopsCount > 0 ? `${stopsCount} ${stopsCount === 1 ? 'parada' : 'paradas'}` : null;
  const shortest = option.routePreference === 'shortest';
  const advantage = shortest ? 'Recorrido más corto' : 'Llegás más rápido';

  return (
    <MotionPressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${option.name}, ${option.formattedTotal}, ${duration} de viaje, ${distance}${
        compare ? `, ${advantage}` : ''
      }, tarifa fija`}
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

      <View className="flex-1 gap-2">
        <View className="flex-row items-center justify-between gap-3">
          <View className="shrink gap-0.5">
            <Typography variant="bodyLarge" weight="semibold" tone="inverse" numberOfLines={1}>
              {option.name}
            </Typography>
            {compare ? (
              <Typography variant="caption" tone="inverse" numberOfLines={1}>
                {advantage}
              </Typography>
            ) : null}
          </View>
          <Typography variant="h2" tone="inverse">
            {option.formattedTotal}
          </Typography>
        </View>
        <View className="flex-row flex-wrap items-center gap-2">
          <RouteFact icon={Clock} label={duration} emphasized={compare && !shortest} />
          <RouteFact icon={Route} label={distance} emphasized={compare && shortest} />
          {stops ? (
            <Typography variant="caption" tone="inverse">
              {stops}
            </Typography>
          ) : null}
        </View>
      </View>
    </MotionPressable>
  );
}
