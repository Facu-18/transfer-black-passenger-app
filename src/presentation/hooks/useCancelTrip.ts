import { router } from 'expo-router';
import { useState } from 'react';

import { cancelTripAction } from '@/core/actions/cancel-trip.action';
import { getCancellationPreviewAction } from '@/core/actions/get-cancellation-preview.action';
import { ApiRequestError } from '@/core/api/api-request-error';
import { useTripStore } from '@/presentation/store/useTripStore';
import { getApiErrorMessage } from '@/presentation/utils/api-error-message';
import {
  buildCancelConfirmationMessage,
  buildCancelledRefundMessage,
  CANCEL_CONFIRMATION_TITLE,
  type CancelStage,
} from '@/presentation/utils/cancellation-copy';
import { handleExpiredSession } from '@/presentation/utils/expired-session';
import { appAlert } from '@/presentation/utils/app-alert';

interface UseCancelTripOptions {
  /** Relee el viaje cuando el backend dice que ya no se puede cancelar. */
  onRefresh: () => void;
}

/** Cancelacion del pasajero, con vista previa de la politica y confirmacion. */
export function useCancelTrip(tripId: string | null, { onRefresh }: UseCancelTripOptions) {
  const [isCancelling, setIsCancelling] = useState(false);
  const resetTrip = useTripStore((state) => state.resetTrip);

  const cancel = async (stage: CancelStage) => {
    if (!tripId || isCancelling) return;

    setIsCancelling(true);

    try {
      const result = await cancelTripAction(tripId);

      // A bordo se queda en el viaje: la pantalla de estado muestra lo recorrido y lo cobrado.
      if (stage === 'onBoard') {
        onRefresh();
        return;
      }

      resetTrip();

      const refundMessage = buildCancelledRefundMessage(result);
      if (refundMessage) {
        appAlert('Viaje cancelado', refundMessage, [
          { text: 'Entendido', onPress: () => router.dismissTo('/home') },
        ]);
      } else {
        router.dismissTo('/home');
        // Sin reintegro que explicar (efectivo, o antes de pagar): igual se confirma que se cancelo.
        appAlert('Viaje cancelado', 'Listo, cancelamos tu viaje.');
      }
    } catch (error: unknown) {
      if (error instanceof ApiRequestError) {
        if (error.status === 401) {
          handleExpiredSession();
          return;
        }

        if (error.code === 'TRIP_CANNOT_BE_CANCELLED') {
          appAlert('Ya no se puede cancelar', 'El viaje avanzó mientras lo cancelabas.', [
            { text: 'Entendido', onPress: onRefresh },
          ]);
          return;
        }
      }

      appAlert('No pudimos cancelar el viaje', getApiErrorMessage(error, 'Intentá de nuevo en unos segundos.'), [
        { text: 'Entendido' },
      ]);
    } finally {
      setIsCancelling(false);
    }
  };

  /**
   * Sin chofer se cancela la busqueda; con chofer asignado, el viaje. Antes de
   * confirmar se consulta la vista previa de la politica, para avisar la
   * penalidad, la deuda y el reembolso reales. Si el backend dice que ya no se
   * puede cancelar, no se ofrece. Si la consulta falla, se permite cancelar
   * igual, pero avisando que puede haber un cargo (no se calla).
   */
  const requestCancel = async (stage: CancelStage) => {
    if (!tripId || isCancelling) return;

    setIsCancelling(true);
    let preview = null;
    try {
      preview = await getCancellationPreviewAction(tripId);
    } catch (error: unknown) {
      if (error instanceof ApiRequestError && error.status === 401) {
        setIsCancelling(false);
        handleExpiredSession();
        return;
      }
      // Sin vista previa se sigue con el texto generico; no es un error fatal.
    }
    setIsCancelling(false);

    if (preview && !preview.cancellable) {
      appAlert('Ya no se puede cancelar', 'El viaje avanzó y ya no se puede cancelar desde la app.', [
        { text: 'Entendido', onPress: onRefresh },
      ]);
      return;
    }

    const onBoard = stage === 'onBoard';
    appAlert(
      CANCEL_CONFIRMATION_TITLE[stage],
      buildCancelConfirmationMessage(stage, preview),
      [
        { text: onBoard ? 'Seguir viaje' : 'Seguir esperando', style: 'cancel' },
        {
          text: onBoard ? 'Finalizar viaje' : preview ? 'Cancelar' : 'Cancelar igual',
          style: 'destructive',
          onPress: () => void cancel(stage),
        },
      ],
    );
  };

  return { requestCancel, isCancelling };
}
