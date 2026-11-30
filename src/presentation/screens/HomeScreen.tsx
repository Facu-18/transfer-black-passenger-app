import { router, useFocusEffect } from 'expo-router';
import {
  Briefcase,
  CalendarCheck,
  Car,
  Clock,
  MapPin,
  Search,
  ShieldCheck,
  UserPlus,
} from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';

import type { Place } from '@/infrastructure/interfaces/places';
import { GlassSurface } from '@/presentation/components/GlassSurface';
import { VisualGradient } from '@/presentation/components/VisualGradient';
import { MotionPressable } from '@/presentation/components/MotionPressable';
import { PlaceRow } from '@/presentation/components/PlaceRow';
import { Skeleton } from '@/presentation/components/Skeleton';
import { Typography } from '@/presentation/components/Typography';
import { ViewMarker } from '@/presentation/components/ViewMarker';
import { UpcomingTripCard } from '@/presentation/components/UpcomingTripCard';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { useCorporateEligibility } from '@/presentation/hooks/useCorporateEligibility';
import { useLocationPermissions, type LocationStatus } from '@/presentation/hooks/useLocationPermissions';
import { useRecentPlaces } from '@/presentation/hooks/useRecentPlaces';
import { useUpcomingTrips } from '@/presentation/hooks/useUpcomingTrips';
import { useSessionRestoreStore } from '@/presentation/store/useSessionRestoreStore';
import { useTripStore } from '@/presentation/store/useTripStore';
import { colors } from '@/presentation/theme/colors';
import { getCorporateIneligibilityMessage } from '@/presentation/utils/corporate-eligibility-copy';
import { darkMapStyle } from '@/presentation/theme/map-style';
import { appAlert } from '@/presentation/utils/app-alert';
import { useSafeInsets } from '@/presentation/hooks/useSafeInsets';

/** Centro de Córdoba: se muestra hasta tener la ubicación del usuario (o si no la comparte). */
const DEFAULT_REGION = { latitude: -31.4201, longitude: -64.1888, latitudeDelta: 0.05, longitudeDelta: 0.05 };

/** Espacio que ocupa la barra de navegación flotante sobre el contenido. */
const TAB_BAR_SPACE = 112;

const GPS_LABELS: Record<LocationStatus, string> = {
  checking: 'Buscando ubicación…',
  granted: 'GPS activo',
  denied: 'Activar ubicación',
  unavailable: 'GPS sin señal · Reintentar',
};

/** Cuanto se monta la hoja de abajo sobre el mapa (`-mt-6`). */
const SHEET_OVERLAP = 24;

export function HomeScreen() {
  const insets = useSafeInsets();
  const { height } = useWindowDimensions();
  const mapRef = useRef<MapView>(null);
  // En Android, `mapPadding` antes de `onMapReady` cierra la app.
  const [mapReady, setMapReady] = useState(false);

  const user = useAuthStore((state) => state.user);
  const isLoadingUser = false;
  const { status: gpsStatus, currentLocation, retry: retryLocation } = useLocationPermissions();
  const { recentPlaces } = useRecentPlaces();
  const origin = useTripStore((state) => state.origin);
  const setDestination = useTripStore((state) => state.setDestination);
  const clearStops = useTripStore((state) => state.clearStops);
  const setPreferredPaymentMethod = useTripStore((state) => state.setPreferredPaymentMethod);
  const { nextTrip } = useUpcomingTrips();
  const crashedTripId = useSessionRestoreStore((state) => state.crashedTripId);
  const setCrashedTripId = useSessionRestoreStore((state) => state.setCrashedTripId);
  const {
    membership: corporateMembership,
    isLoading: isLoadingCorporateMembership,
    error: corporateMembershipError,
    refresh: refreshCorporateMembership,
  } = useCorporateEligibility();

  // El Home es una pestaña que queda montada debajo de la busqueda, la
  // cotizacion y el viaje: su mapa de Google seguiria ocupando memoria y GPU.
  // Se desmonta al perder el foco y se vuelve a montar al volver.
  const [isFocused, setIsFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      return () => {
        setIsFocused(false);
        setMapReady(false);
      };
    }, []),
  );

  // Centra el mapa cada vez que llega una posición nueva, con inclinación para la vista 3D.
  useEffect(() => {
    if (!currentLocation) return;
    mapRef.current?.animateCamera({ center: currentLocation, zoom: 16, pitch: 45 }, { duration: 800 });
  }, [currentLocation]);

  const startSearch = () => {
    setDestination(null);
    clearStops();
    setPreferredPaymentMethod(null);
    router.push('/search');
  };

  const selectRecent = (place: Place) => {
    setDestination(place);
    clearStops();
    setPreferredPaymentMethod(null);
    // Sin origen (no hay ubicación) se completa en la búsqueda; con origen se pasa directo a cotizar.
    router.push(origin ? '/pricing' : '/search');
  };

  // Viaje que quedo marcado como "en pantalla" al cerrarse la app la vez
  // anterior (ver `tripResumeAttemptStorage`): se abre solo cuando el pasajero lo pide.
  const openCrashedTrip = () => {
    if (!crashedTripId) return;
    const tripId = crashedTripId;
    setCrashedTripId(null);
    router.push({ pathname: '/trip/[tripId]', params: { tripId } });
  };

  const startCorporateTrip = () => {
    // Todavia no sabemos si hay vinculo: recien ahi se puede decidir si se
    // ofrece la opcion o se manda a vincular el perfil.
    if (isLoadingCorporateMembership) {
      appAlert('Cuenta corporativa', 'Estamos cargando tu cuenta corporativa. Probá de nuevo en un momento.', [
        { text: 'Entendido' },
      ]);
      return;
    }

    // La consulta fallo (red, servidor): no es lo mismo que "no vinculado",
    // asi que se ofrece reintentar en vez de mandar a vincular de nuevo.
    if (corporateMembershipError) {
      appAlert('Cuenta corporativa', 'No pudimos confirmar tu cuenta corporativa. Probá de nuevo.', [
        { text: 'Reintentar', onPress: () => void refreshCorporateMembership() },
        { text: 'Ahora no', style: 'cancel' },
      ]);
      return;
    }

    if (!corporateMembership) {
      appAlert(
        'Cuenta corporativa',
        'Vinculá tu perfil con el código de tu empresa desde Mi Cuenta para viajar a cuenta corporativa.',
        [
          { text: 'Ir a Mi Cuenta', onPress: () => router.navigate('/account') },
          { text: 'Ahora no', style: 'cancel' },
        ],
      );
      return;
    }

    if (!corporateMembership.canRideOnAccount) {
      appAlert('Cuenta corporativa no disponible', getCorporateIneligibilityMessage(corporateMembership), [
        { text: 'Entendido' },
      ]);
      return;
    }

    setDestination(null);
    clearStops();
    setPreferredPaymentMethod('corporate');
    router.push('/search');
  };

  const firstName = user?.firstName?.trim();
  const canRetryGps = gpsStatus === 'denied' || gpsStatus === 'unavailable';

  return (
    <View className="flex-1 bg-obsidian">
      <View style={{ height: height * 0.42 }}>
        {isFocused ? (
        <MapView
          ref={mapRef}
          style={{ flex: 1 }}
          provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
          customMapStyle={darkMapStyle}
          userInterfaceStyle="dark"
          // Al volver a montarse (ver `isFocused`) arranca donde esta el pasajero, no en el centro de la ciudad.
          initialCamera={
            currentLocation
              ? { center: currentLocation, zoom: 16, pitch: 45, heading: 0 }
              : { center: { latitude: DEFAULT_REGION.latitude, longitude: DEFAULT_REGION.longitude }, zoom: 13, pitch: 0, heading: 0 }
          }
          showsPointsOfInterests={false}
          showsBuildings
          showsCompass={false}
          toolbarEnabled={false}
          pitchEnabled
          // La hoja de abajo se monta 24 px sobre el mapa (`-mt-6`): sin esto tapa el logo de Google.
          mapPadding={mapReady ? { top: 0, right: 0, bottom: SHEET_OVERLAP, left: 0 } : undefined}
          onMapReady={() => setMapReady(true)}
        >
          {currentLocation ? (
            <ViewMarker coordinate={currentLocation} anchor={{ x: 0.5, y: 0.5 }}>
              <View className="h-8 w-8 items-center justify-center rounded-full bg-gold/25">
                <View className="h-3.5 w-3.5 rounded-full border-2 border-obsidian bg-gold" />
              </View>
            </ViewMarker>
          ) : null}
        </MapView>
        ) : (
          <View className="flex-1 bg-obsidian" />
        )}

        <View className="absolute left-0 right-0 top-0 gap-3 px-4" style={{ paddingTop: insets.top + 8 }}>
          <GlassSurface className="flex-row items-center justify-between rounded-2xl px-3 py-2.5">
            <View className="flex-1 flex-row items-center gap-3">
              {/* El avatar es el acceso al perfil (no hay otro boton de cuenta arriba). */}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Ver mi perfil"
                hitSlop={6}
                onPress={() => router.navigate('/account')}
                className="h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 border-gold active:opacity-70"
              >
                {/* La foto es opcional: sin ella, la inicial del nombre. */}
                {user?.avatarUrl ? (
                  <Image
                    source={{ uri: user.avatarUrl }}
                    className="h-full w-full"
                    resizeMode="cover"
                    accessibilityIgnoresInvertColors
                  />
                ) : firstName ?<Typography variant="h3" tone="accent">{firstName.charAt(0).toUpperCase()}</Typography> : <ShieldCheck size={20} color={colors.gold} />}
              </Pressable>
              <View className="flex-1 gap-1">
                <Typography variant="caption" weight="semibold" tone="accent" className="uppercase tracking-widest">
                  Inicio
                </Typography>
                {isLoadingUser && !firstName ? (
                  <Skeleton className="h-5 w-32" />
                ) : (
                  <Typography variant="h3" numberOfLines={1}>
                    {firstName ? `Hola, ${firstName}` : 'Hola'}
                  </Typography>
                )}
              </View>
            </View>
          </GlassSurface>

          <Pressable
            accessibilityRole={canRetryGps ? 'button' : 'text'}
            disabled={!canRetryGps}
            onPress={retryLocation}
            className="flex-row items-center gap-2 self-start rounded-full border border-platinum/15 bg-obsidian/90 px-3 py-1.5"
          >
            <View className={`h-2 w-2 rounded-full ${gpsStatus === 'granted' ? 'bg-gold' : 'bg-ash'}`} />
            <Typography variant="caption" weight="medium" tone={canRetryGps ? 'accent' : 'primary'}>
              {GPS_LABELS[gpsStatus]}
            </Typography>
          </Pressable>
        </View>
      </View>

      <ScrollView
        className="-mt-6 flex-1 overflow-hidden rounded-t-3xl border-t border-charcoal bg-surface"
        contentContainerClassName="gap-3.5 px-5 pt-3"
        contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        <View className="h-1 w-10 self-center rounded-full bg-platinum/20" />

        {crashedTripId ? (
          <GlassSurface className="flex-row items-center gap-3 rounded-2xl px-4 py-3">
            <Car size={20} color={colors.gold} />
            <View className="flex-1 gap-0.5">
              <Typography weight="semibold">Tenés un viaje en curso</Typography>
              <Typography variant="caption" tone="secondary">
                La app se cerró mientras lo mostraba. Tocá para retomarlo.
              </Typography>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Abrir viaje en curso"
              onPress={openCrashedTrip}
              className="rounded-full bg-gold px-4 py-2 active:opacity-80"
            >
              <Typography variant="caption" weight="bold" tone="inverse">
                Abrir
              </Typography>
            </Pressable>
          </GlassSurface>
        ) : null}

        <MotionPressable
          accessibilityRole="search"
          accessibilityLabel="¿A dónde vamos? Buscar destino"
          onPress={startSearch}
          className="relative flex-row items-center gap-3 overflow-hidden rounded-2xl border border-charcoal bg-surface px-4 py-2 active:opacity-80"
        >
          <VisualGradient />
          <Search size={20} color={colors.gold} />
          <Typography variant="bodyLarge" weight="semibold" className="flex-1">
            ¿A dónde vamos?
          </Typography>
          <View className="flex-row items-center gap-2 rounded-lg border border-charcoal bg-field px-3 py-2">
            <Clock size={16} color={colors.ash} />
            <Typography variant="caption" weight="medium">Ahora</Typography>
          </View>
        </MotionPressable>

        {nextTrip ? (
          <UpcomingTripCard
            item={nextTrip}
            onPress={() => router.push({ pathname: '/trips/[tripId]', params: { tripId: nextTrip.id } })}
          />
        ) : null}

        <View className="flex-row gap-2.5">
          <MotionPressable
            accessibilityRole="button"
            onPress={startCorporateTrip}
            accessibilityLabel="Viaje corporativo"
            containerStyle={{ flex: 1 }}
            className="items-start gap-2 overflow-hidden rounded-2xl border border-charcoal bg-surface p-3 active:opacity-80"
          >
            <VisualGradient />
            <View className="h-9 w-9 items-center justify-center rounded-full border border-charcoal bg-field"><Briefcase size={17} color={colors.gold} /></View>
            <Typography variant="caption" weight="semibold">Empresa</Typography>
          </MotionPressable>
          <MotionPressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/guest', params: { from: 'home' } })}
            accessibilityLabel="Para un invitado"
            containerStyle={{ flex: 1 }}
            className="items-start gap-2 overflow-hidden rounded-2xl border border-charcoal bg-surface p-3 active:opacity-80"
          >
            <VisualGradient />
            <View className="h-9 w-9 items-center justify-center rounded-full border border-charcoal bg-field"><UserPlus size={17} color={colors.gold} /></View>
            <Typography variant="caption" weight="semibold">Invitado</Typography>
          </MotionPressable>
          <MotionPressable
            accessibilityRole="button"
            onPress={() => router.push('/reserve')}
            accessibilityLabel="Reservar viaje"
            containerStyle={{ flex: 1 }}
            className="items-start gap-2 overflow-hidden rounded-2xl border border-charcoal bg-surface p-3 active:opacity-80"
          >
            <VisualGradient />
            <View className="h-9 w-9 items-center justify-center rounded-full border border-charcoal bg-field"><CalendarCheck size={17} color={colors.gold} /></View>
            <Typography variant="caption" weight="semibold">Reservar</Typography>
          </MotionPressable>
        </View>

        <View className="gap-3">
          <Typography variant="caption" weight="semibold" tone="secondary" className="uppercase tracking-widest">
            Destinos recientes
          </Typography>

          {recentPlaces.length > 0 ? (
            <GlassSurface className="rounded-2xl">
              {recentPlaces.map((place, index) => (
                <PlaceRow
                  key={place.placeId}
                  icon={MapPin}
                  title={place.name}
                  subtitle={place.detail}
                  isFirst={index === 0}
                  onPress={() => selectRecent(place)}
                />
              ))}
            </GlassSurface>
          ) : (
            <GlassSurface className="items-center gap-1 rounded-2xl px-4 py-6">
              <Typography weight="medium">Todavía no tienes destinos recientes</Typography>
              <Typography variant="caption" tone="secondary" className="text-center">
                Los lugares a los que viajes aparecerán acá para pedirlos más rápido.
              </Typography>
            </GlassSurface>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
