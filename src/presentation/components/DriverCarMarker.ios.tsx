import { useState } from 'react';
import { Image } from 'react-native';

import type { Coordinates } from '@/infrastructure/interfaces/places';
import { useAnimatedCoordinate } from '@/presentation/hooks/useAnimatedCoordinate';
import { useMotionEnabled } from '@/presentation/hooks/useMotionEnabled';
import { MAP_PROVIDER } from '@/presentation/utils/map-provider';

import { ViewMarker } from './ViewMarker';

interface DriverCarMarkerProps {
  coordinate: Coordinates;
}

/** Tamaño de `driver-car.png` en 1x. */
const CAR_SIZE = { width: 30, height: 50 };

/**
 * El mismo auto que en Android, pero como vista dentro del marcador y no con la
 * prop `image`: en iOS esa prop carga el archivo por el bridge viejo de React
 * Native y, si falla, el auto no se dibuja y nadie avisa.
 *
 * El giro depende del mapa: Google rota el marcador (`rotation`); Apple Maps
 * ignora esa prop, asi que se rota la imagen.
 */
export function DriverCarMarker({ coordinate }: DriverCarMarkerProps) {
  const motionEnabled = useMotionEnabled();
  const animated = useAnimatedCoordinate(coordinate, 3_000, motionEnabled);
  // Al terminar de cargar la imagen se vuelve a dibujar: Google le saca una "foto" a la vista.
  const [loaded, setLoaded] = useState(false);
  const isGoogle = MAP_PROVIDER !== undefined;

  return (
    <ViewMarker
      coordinate={animated.coordinate ?? coordinate}
      rotation={isGoogle ? animated.rotation : undefined}
      flat
      anchor={{ x: 0.5, y: 0.5 }}
      zIndex={2}
      accessibilityLabel="Tu chofer"
      redrawKey={loaded ? 'loaded' : 'loading'}
    >
      <Image
        source={require('../../../assets/images/driver-car.png')}
        style={[CAR_SIZE, isGoogle ? null : { transform: [{ rotate: `${animated.rotation}deg` }] }]}
        onLoad={() => setLoaded(true)}
      />
    </ViewMarker>
  );
}
