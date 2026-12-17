import { Car, CircleCheckBig, CircleSlash, Clock, type LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, View } from 'react-native';

import type { PaymentStatus, Trip, TripStatus } from '@/infrastructure/interfaces/trips';
import { colors } from '@/presentation/theme/colors';

import { EarlySettlementCard } from './EarlySettlementCard';
import { Typography } from './Typography';
import { GlassSurface } from './GlassSurface';
import { SecondaryButton } from './SecondaryButton';
import { VIPButton } from './VIPButton';

interface StatusCopy {
  icon: LucideIcon;
  title: string;
  description: string;
  /** Mientras el estado puede cambiar solo, se muestra el indicador de actividad. */
  waiting: boolean;
}

/** El sistema cancelo porque nadie busco mas de `TRIP_SEARCH_TIMEOUT_MINUTES`: estado propio, con reintento. */
function describeNoDriverFound(paidByMp: boolean, paidInCash: boolean): StatusCopy {
  return {
    icon: CircleSlash,
    title: 'No encontramos un chofer disponible',
    description: paidByMp
      ? 'Te devolvemos el pago automáticamente. Podés volver a intentarlo cuando quieras.'
      : paidInCash
        ? 'Con Mercado Pago tenés más choferes disponibles. Podés reintentar pagando así o volver a probar en efectivo.'
        : 'Podés volver a intentarlo cuando quieras.',
    waiting: false,
  };
}

function describe(
  status: TripStatus | null,
  reasonCode: string | null,
  paidByMp: boolean,
  endedEarly: boolean,
  paymentMethod: string | null,
): StatusCopy {
  if (status === 'cancelled' && reasonCode === 'no_driver_found') {
    return describeNoDriverFound(paidByMp, paymentMethod === 'cash');
  }

  // Cortado en curso: se cobra solo el tramo; el detalle va en la tarjeta de liquidacion.
  if (status === 'cancelled' && endedEarly) {
    return {
      icon: CircleSlash,
      title: 'Viaje finalizado antes de llegar',
      description: 'Se cobra solo el tramo recorrido.',
      waiting: false,
    };
  }

  switch (status) {
    case 'draft':
      return {
        icon: Clock,
        title: 'Confirmando tu pago',
        description: 'Cuando Mercado Pago acredite el pago empezamos a buscar tu chofer. Si no llegaste a pagar, podés cancelar el pedido.',
        waiting: true,
      };
    case 'scheduled':
      return {
        icon: Clock,
        title: 'Viaje programado',
        description: 'Te avisamos cuando asignemos a tu chofer.',
        waiting: false,
      };
    case 'in_progress':
      return {
        icon: Car,
        title: 'Viaje en curso',
        description: 'Que disfrutes el viaje.',
        waiting: false,
      };
    case 'completed':
      return {
        icon: CircleCheckBig,
        title: 'Llegaste a destino',
        description: 'Gracias por viajar con Transfer Black.',
        waiting: false,
      };
    case 'cancelled':
      return {
        icon: CircleSlash,
        title: 'El viaje se canceló',
        // La devolucion puede ser automatica o por reclamo segun quien y cuando cancelo:
        // el estado real esta en el detalle del viaje, no se promete ninguna de las dos.
        description: paidByMp
          ? 'El estado de la devolución lo ves en el detalle del viaje, en Mis viajes.'
          : 'Podés pedir otro viaje cuando quieras.',
        waiting: false,
      };
    default:
      return {
        icon: Car,
        title: 'Cargando tu viaje',
        description: 'Estamos consultando el estado de tu viaje.',
        waiting: true,
      };
  }
}

interface TripStatusPanelProps {
  status: TripStatus | null;
  publicCode: string | null;
  error: string | null;
  /** Motivo de la cancelacion (`cancellation_reason_code`); distingue "sin chofer" del resto. */
  reasonCode?: string | null;
  /** Para saber si corresponde avisar que el reembolso de Mercado Pago es automatico. */
  paymentMethod?: string | null;
  paymentStatus?: PaymentStatus | null;
  /** Solo en los estados finales: mientras el viaje sigue, no se sale de aca. */
  onGoHome?: () => void;
  /** Sin chofer disponible: vuelve a cotizar el mismo origen/destino. Reemplaza a "Volver al inicio" como accion principal. */
  onRetry?: () => void;
  /** Efectivo sin chofer: reintenta con Mercado Pago ya elegido. Pasa a ser la accion principal. */
  onRetryWithMercadoPago?: () => void;
  /** Pago pendiente: reabre el checkout; no se ofrece si ya no tenemos la URL. */
  onResumePayment?: () => void;
  /** Pago pendiente: sin esto, el pasajero que cerro el checkout queda sin salida. */
  onCancelPending?: () => void;
  isCancelling?: boolean;
  /** Viaje cortado en curso: muestra lo recorrido y lo cobrado. */
  earlySettlement?: Trip['earlySettlement'];
  refund?: Trip['refund'];
}

/** Estados sin mapa de seguimiento: pago pendiente, en curso, finalizado o cancelado. */
export function TripStatusPanel({
  status,
  publicCode,
  error,
  reasonCode = null,
  paymentMethod = null,
  paymentStatus = null,
  onGoHome,
  onRetry,
  onRetryWithMercadoPago,
  onResumePayment,
  onCancelPending,
  isCancelling = false,
  earlySettlement = null,
  refund = null,
}: TripStatusPanelProps) {
  const paidByMp = paymentMethod === 'account_money' && paymentStatus === 'paid';
  const { icon: Icon, title, description, waiting } = describe(status, reasonCode, paidByMp, earlySettlement !== null, paymentMethod);

  return (
    <View className="gap-5">
      <GlassSurface className="items-center gap-4 rounded-2xl px-4 py-5">
        <View className="h-16 w-16 items-center justify-center rounded-full border border-gold/40 bg-gold/10">
          <Icon size={30} color={status === 'cancelled' ? colors.ash : colors.gold} />
        </View>

        <View className="items-center gap-2">
          <Typography variant="h2" className="text-center">
            {title}
          </Typography>
          <Typography tone="secondary" className="text-center leading-5">
            {description}
          </Typography>
          {publicCode ? (
            <Typography variant="caption" tone="secondary" className="uppercase tracking-widest">
              Viaje {publicCode}
            </Typography>
          ) : null}
        </View>

        {waiting ? <ActivityIndicator color={colors.gold} /> : null}

        {error ? (
          <Typography variant="caption" tone="danger" className="text-center">
            {error}
          </Typography>
        ) : null}
      </GlassSurface>

      {earlySettlement ? (
        <GlassSurface className="rounded-2xl px-4 py-4">
          <EarlySettlementCard
            settlement={earlySettlement}
            trip={{ paymentMethod: paymentMethod ?? '', paymentStatus, refund }}
          />
        </GlassSurface>
      ) : null}

      {onResumePayment || onCancelPending ? (
        <View className="gap-3">
          {onResumePayment ? <VIPButton title="Volver a Mercado Pago" onPress={onResumePayment} /> : null}
          {onCancelPending ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: isCancelling }}
              disabled={isCancelling}
              hitSlop={8}
              onPress={onCancelPending}
              className="items-center"
            >
              <Typography tone="secondary" weight="medium">
                {isCancelling ? 'Cancelando…' : 'Cancelar pedido'}
              </Typography>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {onRetry ? (
        <View className="gap-3">
          {onRetryWithMercadoPago ? (
            <>
              <VIPButton title="Reintentar con Mercado Pago" onPress={onRetryWithMercadoPago} />
              <SecondaryButton title="Volver a intentar en efectivo" onPress={onRetry} />
            </>
          ) : (
            <VIPButton title="Volver a intentar" onPress={onRetry} />
          )}
          {onGoHome ? (
            <Pressable accessibilityRole="button" hitSlop={8} onPress={onGoHome} className="items-center">
              <Typography tone="secondary" weight="medium">
                Volver al inicio
              </Typography>
            </Pressable>
          ) : null}
        </View>
      ) : onGoHome ? (
        <VIPButton title="Volver al inicio" onPress={onGoHome} />
      ) : null}
    </View>
  );
}
