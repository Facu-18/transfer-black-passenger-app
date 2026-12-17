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

      <TripRouteCard origin={origin} stops={stops} destination={destination} fare={fare} />

      <SecondaryButton title="Cancelar búsqueda" icon={X} loading={isCancelling} onPress={onCancel} />
    </View>
  );
}
