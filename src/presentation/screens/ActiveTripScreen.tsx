import { Redirect, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { LocateFixed } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, BackHandler, Pressable, View } from 'react-native';

import type { Coordinates } from '@/infrastructure/interfaces/places';
import { FINISHED_TRIP_STATUSES, type Trip, type TripStatus } from '@/infrastructure/interfaces/trips';
import { tripResumeAttemptStorage } from '@/infrastructure/storage/trip-resume-attempt-storage';
import { ActiveTripMap } from '@/presentation/components/ActiveTripMap';
import { GlassSurface } from '@/presentation/components/GlassSurface';
import { CollapsibleTripPanel } from '@/presentation/components/CollapsibleTripPanel';
import { CoordinatorBanner, ShareTrackingButton } from '@/presentation/components/CoordinatorBanner';
import { DriverEnRoutePanel } from '@/presentation/components/DriverEnRoutePanel';
import { OnBoardPanel } from '@/presentation/components/OnBoardPanel';
import { OnBoardTopBar } from '@/presentation/components/OnBoardTopBar';
import { RadarPulse } from '@/presentation/components/RadarPulse';
import { FadeInView } from '@/presentation/components/FadeInView';
import { ReconnectingBanner } from '@/presentation/components/ReconnectingBanner';
import { TripSearchingPanel } from '@/presentation/components/TripSearchingPanel';
import { TripStatusPanel } from '@/presentation/components/TripStatusPanel';
import { useActiveTrip } from '@/presentation/hooks/useActiveTrip';
import { useCancelTrip } from '@/presentation/hooks/useCancelTrip';
import { useChatUnreadCount } from '@/presentation/hooks/useChatUnreadCount';
import { useDriverEta } from '@/presentation/hooks/useDriverEta';
import { useLiveTripTracking } from '@/presentation/hooks/useLiveTripTracking';
import { useNearbyDrivers } from '@/presentation/hooks/useNearbyDrivers';
import { useResumeCheckout } from '@/presentation/hooks/useResumeCheckout';
import { useSearchProgress } from '@/presentation/hooks/useSearchProgress';
import { isReassigningDriver } from '@/presentation/utils/driver-availability';
import { useTripStore } from '@/presentation/store/useTripStore';
import { colors } from '@/presentation/theme/colors';
import { useSafeInsets } from '@/presentation/hooks/useSafeInsets';

/** Alto estimado del panel hasta que se mide: evita un encuadre raro en el primer frame. */
const INITIAL_PANEL_HEIGHT = 360;
/** Lugar para la barra y el aviso de reconexion sobre el mapa. */
const TOP_BAR_HEIGHT = 64;
/** Lugar que ocupa el boton para compartir el seguimiento, encima del panel. */
const SHARE_BUTTON_SPACE = 64;
/** Misma referencia en cada render: un `[]` nuevo reencuadraria el mapa sin parar. */
const NO_ROUTE: Coordinates[] = [];
/** Tiempo sin cerrarse que cuenta a esta pantalla como "estable" (ver `tripResumeAttemptStorage`). */
const RESUME_ATTEMPT_STABLE_MS = 8000;

type TripView = 'searching' | 'enRoute' | 'arrived' | 'onBoard' | 'status';

function toView(status: TripStatus | null): TripView {
  switch (status) {
    case 'searching':
      return 'searching';
    case 'assigned':
    case 'driver_arriving':
      return 'enRoute';
    case 'driver_arrived':
      return 'arrived';
    case 'in_progress':
      return 'onBoard';
    default:
      return 'status';
  }
}

const peekTimeFormatter = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });

/** Resumen de una linea para el panel minimizado: el mismo estado que ya muestra el panel completo, mas corto. */
function describePeekSummary(view: TripView, trip: Trip | null, etaMinutes: number | null): string {
  switch (view) {
    case 'searching':
      return isReassigningDriver(trip) ? 'Asignando un nuevo conductor…' : 'Buscando chofer…';
    case 'enRoute':
      return etaMinutes !== null
        ? `Tu chofer llega en ${etaMinutes} ${etaMinutes === 1 ? 'minuto' : 'minutos'}`
        : 'Tu chofer viene en camino';
    case 'arrived':
      return 'Tu chofer llegó';
    case 'onBoard':
      return etaMinutes !== null
        ? `En viaje · llegás a las ${peekTimeFormatter.format(new Date(Date.now() + etaMinutes * 60_000))}`
        : 'En viaje…';
    default:
      if (trip?.status === 'completed') return 'Viaje finalizado';
      if (trip?.status === 'cancelled') return 'Viaje cancelado';
      return 'Cargando tu viaje…';
  }
}

/**
 * Misma referencia mientras no cambien las coordenadas: cada consulta del viaje
 * trae un objeto nuevo, y el mapa se reencuadra cuando cambia su destino.
 */
function useStableCoordinates(source: Coordinates | null): Coordinates | null {
  const latitude = source?.latitude;
  const longitude = source?.longitude;

  return useMemo(
    () => (latitude !== undefined && longitude !== undefined ? { latitude, longitude } : null),
    [latitude, longitude],
  );
}

/**
 * Viaje activo: radar mientras se busca chofer, seguimiento del auto hasta el
 * punto de partida y despues hasta el destino. Una sola pantalla que cambia de
 * panel segun el estado, asi las transiciones no recargan el mapa. Al terminar
 * el viaje pasa al recibo.
 */
export function ActiveTripScreen() {
  const { tripId: tripIdParam } = useLocalSearchParams<{ tripId?: string }>();
  const tripId = tripIdParam ?? null;
  const insets = useSafeInsets();

  const { trip, driverLocation, connection, error, refresh } = useActiveTrip(tripId);
  const { requestCancel, isCancelling } = useCancelTrip(tripId, { onRefresh: () => void refresh() });
  const { checkoutUrl, resumeCheckout } = useResumeCheckout(tripId, { onReturn: () => void refresh() });

  // Mientras llega el detalle del viaje se usa lo que se eligio al pedirlo.
  const plannedOrigin = useTripStore((state) => state.origin);
  const plannedDestination = useTripStore((state) => state.destinationLocation);
  const resetTrip = useTripStore((state) => state.resetTrip);

  const view = toView(trip?.status ?? null);
  const onBoard = view === 'onBoard';
  const tracking = view === 'enRoute' || view === 'arrived' || onBoard;

  const pickup = useStableCoordinates(trip?.pickup?.coordinates ?? plannedOrigin?.coordinates ?? null);
  const dropoff = useStableCoordinates(trip?.dropoff?.coordinates ?? plannedDestination?.coordinates ?? null);
  // Con el pasajero arriba, el auto va al destino.
  const target = onBoard ? dropoff : pickup;

  // A bordo, la ruta cotizada (pasa por las paradas): se dibuja y la llegada se mide sobre ella.
  // Se identifica por viaje y largo: cada consulta trae un `trip` nuevo con la misma ruta.
  const quotedRoute = useMemo(
    () => (onBoard && trip && trip.routePoints.length > 1 ? trip.routePoints : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [onBoard, trip?.id, trip?.routePoints.length],
  );
  const eta = useDriverEta(tripId, driverLocation?.coordinates ?? null, target, view === 'enRoute' || onBoard, quotedRoute);
  // Autos libres cerca de la partida, de fondo mientras se busca chofer.
  const nearbyDrivers = useNearbyDrivers(tripId, view === 'searching');
  // Barra del radar: cuanto de la ventana de busqueda ya paso.
  const searchProgress = useSearchProgress(
    view === 'searching',
    trip?.searchingAt ?? null,
    trip?.searchExpiresAt ?? null,
  );
  // Dynamic Island / pantalla bloqueada (iOS) y notificacion en curso (Android).
  useLiveTripTracking(trip, eta.minutes);

  const [panelHeight, setPanelHeight] = useState(INITIAL_PANEL_HEIGHT);
  // Cada toque en "Destino" suma uno: el mapa anima la camara al destino.
  const [focusRequest, setFocusRequest] = useState(0);
  const focusDestination = useCallback(() => setFocusRequest((count) => count + 1), []);

  // Buscando chofer el mapa se puede mover; el radar va fijo encima, asi que al
  // arrastrarlo se oculta (el origen pasa a marcarse en el mapa) hasta recentrar.
  const [radarDetached, setRadarDetached] = useState(false);
  const [recenterRequest, setRecenterRequest] = useState(0);
  const detachRadar = useCallback(() => setRadarDetached(true), []);
  const recenterRadar = useCallback(() => {
    setRadarDetached(false);
    setRecenterRequest((count) => count + 1);
  }, []);
  useEffect(() => {
    if (view !== 'searching') setRadarDetached(false);
  }, [view]);

  const isFinished = trip ? FINISHED_TRIP_STATUSES.includes(trip.status) : false;
  const paymentPending = trip?.status === 'draft';
  // El sistema cancelo porque nadie busco mas de `TRIP_SEARCH_TIMEOUT_MINUTES`: se ofrece reintentar.
  const noDriverFound = trip?.status === 'cancelled' && trip.cancellationReasonCode === 'no_driver_found';

  // Badge del chat: solo tiene sentido con chofer asignado y esta pantalla al frente.
  // Mientras esta pantalla queda tapada (chat abierto, telefono bloqueado, app
  // en segundo plano) el mapa nativo de Android queda desconectado: la ruta,
  // los marcadores y la camara que se agregan en ese momento (por ejemplo, al
  // pasar a "a bordo") no se dibujan nunca. Al volver a estar a la vista se
  // monta un mapa nuevo (`key`), que arranca con el estado actual del viaje.
  const [mapEpoch, setMapEpoch] = useState(0);
  const wasHidden = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (wasHidden.current) setMapEpoch((epoch) => epoch + 1);
      wasHidden.current = false;
      return () => {
        wasHidden.current = true;
      };
    }, []),
  );
  useEffect(() => {
    let wentToBackground = false;
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') wentToBackground = true;
      if (state === 'active' && wentToBackground) {
        wentToBackground = false;
        setMapEpoch((epoch) => epoch + 1);
      }
    });
    return () => subscription.remove();
  }, []);

  // Paradas del recorrido para el mapa: se recalcula solo si cambian.
  const stopPoints = useMemo(() => trip?.stops.map((stop) => stop.coordinates) ?? NO_ROUTE, [trip?.stops]);
  const unreadChatCount = useChatUnreadCount(tripId, trip?.driverId != null && !isFinished);

  const showBoardingPin =
    trip?.requirePin === true &&
    trip.boardingPin !== null &&
    trip.status !== 'in_progress' &&
    !isFinished;

  // Viaje terminado: al recibo con `replace`, asi "atras" no vuelve al seguimiento.
  useEffect(() => {
    if (tripId && trip?.status === 'completed') {
      void tripResumeAttemptStorage.clear();
      router.replace({ pathname: '/receipt/[tripId]', params: { tripId } });
    }
  }, [tripId, trip?.status]);

  const goHome = useCallback(() => {
    void tripResumeAttemptStorage.clear();
    resetTrip();
    router.dismissTo('/home');
  }, [resetTrip]);

  // Marca "estoy mostrando este viaje" (al retomarlo al abrir la app o al
  // entrar de forma normal): si la app se cierra antes de estabilizarse, el
  // proximo arranque encuentra la marca y no vuelve a navegar sola aca. Se
  // borra sola a los pocos segundos; si la pantalla se desmonta antes (el
  // usuario sale por las vias de arriba, que ya la borran), el timeout
  // simplemente se cancela sin volver a escribir nada.
  useEffect(() => {
    if (!tripId) return undefined;

    // `ensure`: si la restauracion ya anoto este intento, no se cuenta dos veces.
    void tripResumeAttemptStorage.ensure(tripId);
    const stableTimer = setTimeout(() => {
      void tripResumeAttemptStorage.clear();
    }, RESUME_ATTEMPT_STABLE_MS);

    // Pasar a segundo plano no es un cierre por error: un crash no pasa por
    // aca, y cerrar la app a mano (deslizarla) siempre pasa primero. Sin esto,
    // cerrarla antes de los 8 s hacia que el proximo arranque no abriera el viaje.
    const appStateSubscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') void tripResumeAttemptStorage.clear();
    });

    return () => {
      clearTimeout(stableTimer);
      appStateSubscription.remove();
    };
  }, [tripId]);

  // Mismo origen/destino, sin tocar el store: una nueva cotizacion crea otro borrador.
  const retrySearch = useCallback(() => {
    router.replace('/pricing');
  }, []);

  // Efectivo sin chofer: la cotizacion arranca con Mercado Pago elegido, en un toque.
  const setPreferredPaymentMethod = useTripStore((state) => state.setPreferredPaymentMethod);
  const retryWithMercadoPago = useCallback(() => {
    setPreferredPaymentMethod('account_money');
    router.replace('/pricing');
  }, [setPreferredPaymentMethod]);

  // Mientras el viaje sigue, "atras" no saca de aca: se perderia el seguimiento
  // y hoy no hay otra forma de volver a esta pantalla.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (isFinished) {
          goHome();
        }
        return true;
      });
      return () => subscription.remove();
    }, [isFinished, goHome]),
  );

  if (!tripId) {
    return <Redirect href="/home" />;
  }

  const topInset = insets.top + TOP_BAR_HEIGHT;

  return (
    <View className="flex-1 bg-obsidian">
      <ActiveTripMap
        key={mapEpoch}
        target={target}
        targetKind={onBoard ? 'dropoff' : 'pickup'}
        mode={tracking ? 'tracking' : 'searching'}
        driver={
          tracking && driverLocation?.coordinates
            ? { coordinate: driverLocation.coordinates }
            : null
        }
        routePoints={eta.route?.points ?? NO_ROUTE}
        topInset={topInset}
        bottomInset={panelHeight}
        focusRequest={focusRequest}
        focusPoint={dropoff}
        stops={stopPoints}
        nearbyDrivers={nearbyDrivers}
        onUserPan={view === 'searching' ? detachRadar : undefined}
        showSearchPickup={radarDetached}
        recenterRequest={recenterRequest}
      />

      {view === 'searching' && pickup && !radarDetached ? (
        <View
          pointerEvents="none"
          className="absolute left-0 right-0 items-center justify-center"
          style={{ top: topInset, bottom: panelHeight }}
        >
          <RadarPulse />
        </View>
      ) : null}

      {view === 'searching' && radarDetached ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Centrar el mapa en el punto de partida"
          hitSlop={8}
          onPress={recenterRadar}
          className="absolute right-5 h-11 w-11 items-center justify-center rounded-full border border-charcoal bg-obsidian/80 active:opacity-80"
          // Por encima del boton para compartir el seguimiento del invitado, si esta.
          style={{ bottom: panelHeight + 12 + (trip?.thirdParty && trip.trackingUrl ? SHARE_BUTTON_SPACE : 0) }}
        >
          <LocateFixed size={20} color={colors.gold} />
        </Pressable>
      ) : null}

      <View className="absolute left-0 right-0 gap-2 px-5" style={{ top: insets.top + 8 }} pointerEvents="box-none">
        {onBoard ? <OnBoardTopBar destination={trip?.dropoff?.address ?? null} /> : null}
        {trip?.thirdParty && !isFinished ? <CoordinatorBanner guestName={trip.thirdParty.name} /> : null}
        <ReconnectingBanner visible={connection === 'reconnecting' && !isFinished} />
      </View>

      {/* Seguimiento para el invitado: bien a la vista, justo encima del panel del viaje. */}
      {trip?.thirdParty && !isFinished && trip.trackingUrl ? (
        <View className="absolute left-0 right-0 px-5" style={{ bottom: panelHeight + 12 }} pointerEvents="box-none">
          <ShareTrackingButton
            guestName={trip.thirdParty.name}
            trackingUrl={trip.trackingUrl}
            guestPhoneE164={trip.thirdParty.phoneE164}
          />
        </View>
      ) : null}

      <CollapsibleTripPanel
        summary={describePeekSummary(view, trip, eta.minutes)}
        stateKey={view}
        onHeightChange={setPanelHeight}
        bottomInset={insets.bottom}
      >
        {/* La clave por vista hace que cada cambio de panel entre deslizandose. */}
        <FadeInView key={view}>
          {view === 'searching' ? (
            <GlassSurface tone="sheet" className="rounded-2xl p-3">
              <TripSearchingPanel
                origin={trip?.pickup?.address ?? plannedOrigin?.address ?? null}
                destination={trip?.dropoff?.address ?? plannedDestination?.address ?? null}
                stops={trip?.stops.map((stop) => stop.address) ?? []}
                fare={trip?.formattedFare ?? null}
                isCancelling={isCancelling}
                onCancel={() => void requestCancel('searching')}
                reassigning={isReassigningDriver(trip)}
                progress={searchProgress}
              />
            </GlassSurface>
          ) : (view === 'enRoute' || view === 'arrived') && trip ? (
            <DriverEnRoutePanel
              trip={trip}
              arrived={view === 'arrived'}
              etaMinutes={eta.minutes}
              distanceKm={eta.distanceKm}
              isCancelling={isCancelling}
              onCancel={() => void requestCancel(view === 'arrived' ? 'arrived' : 'driver')}
              unreadChatCount={unreadChatCount}
              boardingPin={showBoardingPin ? trip.boardingPin : null}
            />
          ) : onBoard && trip ? (
            <OnBoardPanel
              trip={trip}
              etaMinutes={eta.minutes}
              unreadChatCount={unreadChatCount}
              onFocusDestination={focusDestination}
              isCancelling={isCancelling}
              onCancel={() => void requestCancel('onBoard')}
            />
          ) : (
            <TripStatusPanel
              status={trip?.status ?? null}
              publicCode={trip?.publicCode ?? null}
              error={error}
              reasonCode={trip?.cancellationReasonCode ?? null}
              paymentMethod={trip?.paymentMethod ?? null}
              paymentStatus={trip?.paymentStatus ?? null}
              earlySettlement={trip?.earlySettlement ?? null}
              refund={trip?.refund ?? null}
              {...(isFinished ? { onGoHome: goHome } : {})}
              {...(noDriverFound ? { onRetry: retrySearch } : {})}
              {...(noDriverFound && trip?.paymentMethod === 'cash' ? { onRetryWithMercadoPago: retryWithMercadoPago } : {})}
              {...(paymentPending ? { onCancelPending: () => void requestCancel('payment'), isCancelling } : {})}
              {...(paymentPending && checkoutUrl ? { onResumePayment: () => void resumeCheckout() } : {})}
            />
          )}
        </FadeInView>
      </CollapsibleTripPanel>
    </View>
  );
}
