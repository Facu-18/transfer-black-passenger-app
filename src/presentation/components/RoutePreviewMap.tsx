import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';

import type { Coordinates } from '@/infrastructure/interfaces/places';
import { DriverCarMarker } from '@/presentation/components/DriverCarMarker';
import { RouteLine } from '@/presentation/components/RouteLine';
import { StopMarkerBadge } from '@/presentation/components/StopMarkerBadge';
import { ViewMarker } from '@/presentation/components/ViewMarker';
import { nearbyDriverKey } from '@/presentation/hooks/useNearbyDrivers';
import { darkMapStyle } from '@/presentation/theme/map-style';
import { routeFitKey } from '@/presentation/utils/route-fit-key';

interface RoutePreviewMapProps {
  origin: Coordinates;
  destination: Coordinates;
  /** Paradas intermedias en orden; se marcan numeradas. */
  stops?: Coordinates[];
  /** Trazado de la ruta cotizada; vacio mientras llega la cotizacion. */
  points: Coordinates[];
  /** Alto del panel inferior, para que la ruta no quede debajo de el. */
  bottomInset: number;
  /** Margen superior del encuadre: lo que tapan los controles flotantes de arriba. */
  topInset?: number;
  /** Autos disponibles cerca de la partida, de referencia mientras se cotiza. */
  nearbyDrivers?: Coordinates[];
  /** El pasajero toco o arrastro el mapa (por ejemplo, para bajar la hoja que lo tapa). */
  onUserTouch?: () => void;
}

const NONE: Coordinates[] = [];
/**
 * Radio de las esquinas superiores del panel (`rounded-t-3xl`): el mapa se mete
 * esa medida debajo del panel para que detras de las esquinas se vea mapa y no
 * el fondo negro de la pantalla.
 */
const SHEET_CORNER_RADIUS = 24;

/** Mapa oscuro con la ruta del viaje, encuadrada entre origen y destino. */
export function RoutePreviewMap({
  origin,
  destination,
  stops = NONE,
  points,
  bottomInset,
  topInset = 140,
  nearbyDrivers = NONE,
  onUserTouch,
}: RoutePreviewMapProps) {
  const mapRef = useRef<MapView>(null);
  const [mapReady, setMapReady] = useState(false);
  // Alto del mapa ya medido: con cada cambio de tamaño se vuelve a encuadrar.
  const [mapHeight, setMapHeight] = useState(0);
  const dragNotified = useRef(false);

  // Lo que se encuadra: la ruta cotizada o, mientras llega, los puntos del recorrido.
  const fitCoordinates = useMemo(
    () => (points.length > 0 ? points : [origin, ...stops, destination]),
    [points, origin, stops, destination],
  );
  // Quien llama pasa arrays nuevos en cada render (`points ?? []`): se encuadra
  // por contenido, no por referencia, o la camara no para de moverse.
  const fitKey = routeFitKey(fitCoordinates);
  const fitCoordinatesRef = useRef(fitCoordinates);
  fitCoordinatesRef.current = fitCoordinates;

  useEffect(() => {
    const coordinates = fitCoordinatesRef.current;

    if (!mapReady || mapHeight === 0) return;
    // El mapa termina casi donde empieza el panel (ver `marginBottom`): margen para
    // la barra de arriba y, abajo, un respiro mas lo que tapan las esquinas.
    mapRef.current?.fitToCoordinates(coordinates, {
      edgePadding: { top: topInset, right: 64, bottom: 48 + SHEET_CORNER_RADIUS, left: 64 },
      animated: true,
    });
  }, [fitKey, mapReady, mapHeight, topInset]);

  return (
    <MapView
      ref={mapRef}
      // El mapa termina donde empieza el panel, salvo el redondeo de sus esquinas:
      // asi el logo de Google queda a la vista (es obligatorio) y el encuadre no
      // depende de un `mapPadding` que cambie, que en Android llega al mapa nativo
      // despues del comando de encuadre del mismo render.
      style={{ flex: 1, marginBottom: Math.max(0, bottomInset - SHEET_CORNER_RADIUS) }}
      // Fijo, asi no compite con el encuadre: sube el logo por encima de las esquinas del panel.
      mapPadding={{ top: 0, right: 0, bottom: SHEET_CORNER_RADIUS, left: 0 }}
      onLayout={(event) => setMapHeight(Math.round(event.nativeEvent.layout.height))}
      provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
      customMapStyle={darkMapStyle}
      userInterfaceStyle="dark"
      onMapReady={() => setMapReady(true)}
      onPress={onUserTouch}
      // `onPanDrag` llega en cada cuadro del arrastre: se avisa una sola vez por gesto.
      onPanDrag={() => {
        if (dragNotified.current) return;
        dragNotified.current = true;
        onUserTouch?.();
      }}
      onRegionChangeComplete={() => {
        dragNotified.current = false;
      }}
      initialRegion={{
        latitude: origin.latitude,
        longitude: origin.longitude,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      }}
      showsPointsOfInterests={false}
      showsCompass={false}
      toolbarEnabled={false}
    >
      {points.length > 0 ? (
        <RouteLine coordinates={points} />
      ) : (
        // Sin ruta cotizada todavia: el orden del recorrido en linea punteada.
        <RouteLine coordinates={[origin, ...stops, destination]} dashed />
      )}

      {/* Partida con halo: se distingue de las paradas numeradas. */}
      <ViewMarker coordinate={origin} anchor={{ x: 0.5, y: 0.5 }}>
        <View className="h-8 w-8 items-center justify-center rounded-full bg-gold/25">
          <View className="h-3.5 w-3.5 rounded-full border-2 border-obsidian bg-gold" />
        </View>
      </ViewMarker>

      {stops.map((stop, index) => (
        <ViewMarker key={`stop-${index}`} coordinate={stop} anchor={{ x: 0.5, y: 0.5 }} redrawKey={index}>
          <StopMarkerBadge number={index + 1} />
        </ViewMarker>
      ))}

      <ViewMarker coordinate={destination} anchor={{ x: 0.5, y: 0.5 }}>
        <View className="h-4 w-4 border-2 border-obsidian bg-platinum" />
      </ViewMarker>

      {/* Detras de `mapReady`, como en el seguimiento: en Android un Marker con imagen agregado antes no siempre se dibuja. */}
      {mapReady
        ? nearbyDrivers.map((point) => <DriverCarMarker key={nearbyDriverKey(point)} coordinate={point} />)
        : null}
    </MapView>
  );
}
