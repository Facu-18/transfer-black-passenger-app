import { X } from 'lucide-react-native';
import { View } from 'react-native';

import { REASSIGNING_DRIVER_DESCRIPTION, REASSIGNING_DRIVER_TITLE } from '@/presentation/utils/driver-availability';

import { SecondaryButton } from './SecondaryButton';
import { TripRouteCard } from './TripRouteCard';
import { Typography } from './Typography';

interface TripSearchingPanelProps {
  origin: string | null;
  destination: string | null;
  /** Paradas intermedias en orden. */
  stops: string[];
  fare: string | null;
  isCancelling: boolean;
  onCancel: () => void;
  /** El chofer reservado no tomo el viaje y se busca otro: copia neutra, sin el motivo. */
  reassigning?: boolean;
  /** Avance de la busqueda (0 a 1) sobre el tiempo maximo que se busca chofer. */
  progress: number;
}

/** Barra del tiempo de busqueda: cuanto de la ventana para conectar con un chofer ya paso. */
function SearchProgressBar({ progress }: { progress: number }) {
  const percent = Math.round(progress * 100);

  return (
    <View
      className="gap-2"
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Tiempo de búsqueda de chofer"
      accessibilityValue={{ min: 0, max: 100, now: percent }}
    >
      <View className="flex-row items-center justify-between gap-3">
        <Typography variant="caption" weight="semibold" tone="secondary" className="shrink">
          Conectando con un chofer
        </Typography>
        <Typography variant="caption" weight="semibold" tone="accent">
          {percent}%
        </Typography>
      </View>
      <View className="h-1.5 w-full overflow-hidden rounded-full bg-charcoal">
        <View className="h-full rounded-full bg-gold" style={{ width: `${percent}%` }} />
      </View>
    </View>
  );
}

/** Panel del radar: la busqueda en curso y la salida para cancelarla. */
export function TripSearchingPanel({
  origin,
  destination,
  stops,
  fare,
  isCancelling,
  onCancel,
  reassigning = false,
  progress,
}: TripSearchingPanelProps) {
  return (
    <View className="gap-5">
      <View className="items-center gap-2">
        <View className="flex-row items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3 py-1">
          <View className="h-1.5 w-1.5 rounded-full bg-gold" />
          <Typography variant="caption" weight="semibold" tone="accent" className="uppercase tracking-widest">
            Red VIP activa
          </Typography>
        </View>
        <Typography variant="h2" className="text-center">
          {reassigning ? REASSIGNING_DRIVER_TITLE : 'Contactando choferes VIP…'}
        </Typography>
        <Typography tone="secondary" className="text-center leading-5">
          {reassigning
            ? REASSIGNING_DRIVER_DESCRIPTION
            : 'Le avisamos a los choferes más cercanos. Te confirmamos apenas uno acepte.'}
        </Typography>
      </View>

      <SearchProgressBar progress={progress} />

      <TripRouteCard origin={origin} stops={stops} destination={destination} fare={fare} />

      <SecondaryButton title="Cancelar búsqueda" icon={X} loading={isCancelling} onPress={onCancel} />
    </View>
  );
}
