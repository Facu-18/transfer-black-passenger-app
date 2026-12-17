import { View } from 'react-native';

import type { Trip, TripEarlySettlement } from '@/infrastructure/interfaces/trips';
import { describeEndedBy, describeSettlementStatus, describeTravelled } from '@/presentation/utils/early-settlement-copy';

import { Typography } from './Typography';

interface EarlySettlementCardProps {
  settlement: TripEarlySettlement;
  trip: Pick<Trip, 'paymentMethod' | 'paymentStatus' | 'refund'>;
}

function Row({ label, value, emphasized = false }: { label: string; value: string; emphasized?: boolean }) {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <Typography tone="secondary">{label}</Typography>
      <Typography weight="semibold" tone={emphasized ? 'accent' : 'primary'}>
        {value}
      </Typography>
    </View>
  );
}

/**
 * Liquidacion de un viaje cortado en curso: quien lo finalizo, lo recorrido,
 * lo cotizado contra lo cobrado y como quedo la plata (reembolso parcial,
 * saldo pendiente o cargo a la empresa). La usan el estado del viaje y el
 * detalle del historial.
 */
export function EarlySettlementCard({ settlement, trip }: EarlySettlementCardProps) {
  const endedBy = describeEndedBy(settlement.endedBy);
  const travelled = describeTravelled(settlement.distanceKm, settlement.durationMinutes);
  const status = describeSettlementStatus({
    paymentMethod: trip.paymentMethod,
    paymentStatus: trip.paymentStatus,
    refund: trip.refund,
    formattedCharged: settlement.charged.formattedAmount,
  });

  return (
    <View className="gap-3">
      {endedBy ? <Typography weight="semibold">{endedBy} antes de llegar al destino.</Typography> : null}
      {travelled ? <Row label="Recorrido" value={travelled} /> : null}
      {settlement.quoted ? <Row label="Total cotizado" value={settlement.quoted.formattedAmount} /> : null}
      <Row label="Total cobrado" value={settlement.charged.formattedAmount} emphasized />
      {status ? (
        <Typography tone="secondary" className="border-t border-charcoal pt-3 leading-5">
          {status}
        </Typography>
      ) : null}
    </View>
  );
}
