import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { confirmRideAction } from '@/core/actions/confirm-ride.action';
import { ApiRequestError } from '@/core/api/api-request-error';
import { newIdempotencyKey } from '@/core/api/idempotency';
import type { FareOption, RideQuote } from '@/infrastructure/interfaces/trips';
import { invalidateCorporateEligibility, useCorporateEligibility } from '@/presentation/hooks/useCorporateEligibility';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { useTripStore } from '@/presentation/store/useTripStore';
import { getApiErrorMessage } from '@/presentation/utils/api-error-message';
import { getCorporateErrorMessage } from '@/presentation/utils/corporate-error-message';
import { exceedsCompanyBalance } from '@/presentation/utils/corporate-eligibility-copy';
import { handleExpiredSession } from '@/presentation/utils/expired-session';
import { openCheckout } from '@/presentation/utils/open-checkout';
import { appAlert } from '@/presentation/utils/app-alert';
import { NO_CASH_DRIVERS_MESSAGE, NO_CASH_DRIVERS_TITLE, shouldSuggestMercadoPago } from '@/presentation/utils/driver-availability';
import { DEFAULT_PAYMENT_OPTION, toPaymentMethod, toPaymentOption, type PaymentOption } from '@/presentation/utils/payment-options';

interface UseConfirmRideOptions {
  quote: RideQuote | null;
  selectedFare: FareOption | null;
  /** Se llama cuando la tarifa vencio y hay que cotizar de nuevo. */
  onQuoteExpired: () => void;
}

export function useConfirmRide({ quote, selectedFare, onQuoteExpired }: UseConfirmRideOptions) {
  const preferredPaymentMethod = useTripStore((state) => state.preferredPaymentMethod);
  // Arranca en el medio preferido (p. ej. "Viaje corporativo" del Home) o en
  // Mercado Pago, como antes de que existiera esa preferencia.
  const [paymentOption, setPaymentOption] = useState<PaymentOption>(() => toPaymentOption(preferredPaymentMethod));
  // Lo que viaja al backend: "Tarjeta" y "Mercado Pago" son el mismo `account_money`.
  const paymentMethod = toPaymentMethod(paymentOption);
  const [isConfirming, setIsConfirming] = useState(false);
  const guestPassenger = useTripStore((state) => state.guestPassenger);
  const setPendingCheckout = useTripStore((state) => state.setPendingCheckout);

  // Misma consulta que la pastilla de pago (comparten cache): si ya sabemos
  // que no se puede viajar a cuenta corporativa, no se puede dejar ese medio
  // elegido a ciegas, aunque venga precargado desde el Home.
  const { membership: corporateMembership, isLoading: isCorporateEligibilityLoading } = useCorporateEligibility();
  // El saldo alcanzaba cuando se consulto membership/me, pero esta tarifa en
  // particular puede superarlo: no se puede dejar `corporate` elegido en ese caso.
  const canUseCorporate =
    corporateMembership?.canRideOnAccount === true &&
    !(selectedFare && exceedsCompanyBalance(corporateMembership, selectedFare.totalAmount));

  useEffect(() => {
    if (!isCorporateEligibilityLoading && paymentMethod === 'corporate' && !canUseCorporate) {
      setPaymentOption(DEFAULT_PAYMENT_OPTION);
    }
  }, [isCorporateEligibilityLoading, canUseCorporate, paymentMethod]);

  // Una clave por borrador: mientras sea el mismo viaje, reintentar no duplica el cobro.
  const idempotencyKey = useRef(newIdempotencyKey());
  const keyOwnerTripId = useRef(quote?.tripId ?? null);

  useEffect(() => {
    if (quote && keyOwnerTripId.current !== quote.tripId) {
      keyOwnerTripId.current = quote.tripId;
      idempotencyKey.current = newIdempotencyKey();
    }
  }, [quote]);

  // Cambiar el invitado cambia el cuerpo de la confirmacion: con la misma
  // clave, el backend devolveria la respuesta del intento anterior.
  const keyOwnerGuest = useRef(guestPassenger);

  useEffect(() => {
    if (keyOwnerGuest.current !== guestPassenger) {
      keyOwnerGuest.current = guestPassenger;
      idempotencyKey.current = newIdempotencyKey();
    }
  }, [guestPassenger]);

  // El medio de pago tambien es parte del cuerpo que hashea el backend para la
  // idempotencia: cambiarlo sin renovar la clave devolveria el intento anterior.
  const keyOwnerPaymentMethod = useRef(paymentMethod);

  useEffect(() => {
    if (keyOwnerPaymentMethod.current !== paymentMethod) {
      keyOwnerPaymentMethod.current = paymentMethod;
      idempotencyKey.current = newIdempotencyKey();
    }
  }, [paymentMethod]);

  const confirm = async () => {
    if (!quote || !selectedFare || isConfirming) {
      return;
    }

    // Todavia no sabemos si se puede viajar a cuenta corporativa: mejor
    // frenar aca que dejar pasar un cobro elegido mientras la pastilla
    // corporativa todavia esta escondida en la pantalla.
    if (paymentMethod === 'corporate' && isCorporateEligibilityLoading) {
      appAlert('Cuenta corporativa', 'Estamos confirmando tu cuenta corporativa. Probá de nuevo en un momento.', [
        { text: 'Entendido' },
      ]);
      return;
    }

    setIsConfirming(true);
    // Tras `router.replace` esta pantalla esta saliendo: si cambia su estado en
    // ese mismo momento, Fabric en Android puede mover vistas dentro de una
    // pantalla en transicion de salida y cierra la app ("View already has a
    // parent", react-native-screens#4677). Por eso no se vuelve a habilitar.
    let leftScreen = false;

    try {
      const trip = await confirmRideAction({
        tripId: quote.tripId,
        fareQuoteId: selectedFare.id,
        paymentMethod,
        idempotencyKey: idempotencyKey.current,
        guestPassenger,
      });

      // El remanente del mes cambio: se descarta el cache para que la proxima
      // consulta traiga el monto actualizado en vez del que ya no es cierto.
      if (paymentMethod === 'corporate') {
        invalidateCorporateEligibility();
      }

      // Con efectivo el viaje ya esta en `searching` y la pantalla del viaje
      // arranca con el radar. Con Mercado Pago queda en `draft` hasta que se
      // acredite el pago; ese aviso llega por webhook al backend y de ahi, por
      // socket, a la pantalla del viaje, que puede reabrir este mismo checkout.
      if (trip.checkoutUrl) {
        setPendingCheckout({ tripId: trip.tripId, url: trip.checkoutUrl });
        await openCheckout(trip.checkoutUrl);
      }

      // Entra de una al seguimiento, que ya consulta el estado real al montarse:
      // no hace falta un refetch aparte, vuelva el navegador con exito, cancelado o sin volver.
      leftScreen = true;
      router.replace({ pathname: '/trip/[tripId]', params: { tripId: trip.tripId } });
    } catch (error: unknown) {
      if (error instanceof ApiRequestError) {
        if (error.status === 401) {
          handleExpiredSession();
          return;
        }

        if (error.code === 'PROFILE_INCOMPLETE') {
          // La ruta muestra el formulario en este mismo lugar (`RequireCompleteProfile`).
          useAuthStore.getState().markProfileIncomplete();
          return;
        }

        if (error.code === 'FARE_QUOTE_EXPIRED') {
          appAlert('La tarifa venció', 'Estamos calculando el precio otra vez.', [{ text: 'Entendido' }]);
          onQuoteExpired();
          return;
        }

        // Con una cotizacion bloqueada el boton ya esta deshabilitado; si igual
        // llega este error, se cotiza de nuevo para que se vea el aviso.
        if (error.code === 'RED_ZONE_BLOCKED') {
          appAlert(
            'No podemos tomar este viaje',
            'El origen o el destino está en una zona restringida. Elegí un punto cercano, fuera de la zona.',
            [{ text: 'Entendido' }],
          );
          onQuoteExpired();
          return;
        }

        if (error.code === 'INVALID_TRIP_TRANSITION') {
          appAlert('Este viaje ya no se puede confirmar', 'Volvé a pedirlo desde el inicio.', [
            { text: 'Entendido', onPress: () => router.replace('/home') },
          ]);
          return;
        }

        // Sin choferes que acepten efectivo: un toque cambia a Mercado Pago y se vuelve a confirmar.
        if (shouldSuggestMercadoPago(error.code, paymentMethod)) {
          appAlert(NO_CASH_DRIVERS_TITLE, NO_CASH_DRIVERS_MESSAGE, [
            { text: 'Ahora no', style: 'cancel' },
            { text: 'Pagar con Mercado Pago', onPress: () => setPaymentOption('mercado_pago') },
          ]);
          return;
        }

        const corporateMessage = getCorporateErrorMessage(error);
        if (corporateMessage) {
          // El medio elegido no funciono: se vuelve a efectivo para no
          // dejar seleccionado un pago que va a fallar de nuevo, y se
          // descarta el cache: el limite, el estado de la empresa o el
          // centro de costo cambiaron y la proxima consulta tiene que
          // traerlos de nuevo en vez de repetir lo que ya sabemos que esta mal.
          setPaymentOption(DEFAULT_PAYMENT_OPTION);
          invalidateCorporateEligibility();
          appAlert('No pudimos cobrar con tu cuenta corporativa', corporateMessage, [{ text: 'Entendido' }]);
          return;
        }
      }

      appAlert('No pudimos confirmar el viaje', getApiErrorMessage(error, 'Intentá de nuevo en unos segundos.'), [
        { text: 'Entendido' },
      ]);
    } finally {
      if (!leftScreen) setIsConfirming(false);
    }
  };

  return { paymentOption, setPaymentOption, confirm, isConfirming };
}
