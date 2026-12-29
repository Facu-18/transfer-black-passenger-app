import { Polyline, type LatLng } from 'react-native-maps';

import { colors } from '@/presentation/theme/colors';

interface RouteLineProps {
  coordinates: LatLng[];
  zIndex?: number;
}

// Mismo metal que la tarjeta de tarifa (degradado electrum): una Polyline no
// admite degradado a lo ancho, asi que va en capas, del borde oscuro al brillo.
const LAYERS = [
  { color: colors.goldDeep, width: 8 },
  { color: colors.gold, width: 5 },
  { color: colors.goldLight, width: 1.5 },
];

/**
 * Ruta de los mapas, en el dorado de la tarjeta de Prioridad. Siempre continua:
 * Google Maps no borra un `lineDashPattern` ya aplicado al volver a `undefined`, y
 * los puntos quedaban mezclados con la linea de la ruta real.
 */
export function RouteLine({ coordinates, zIndex = 1 }: RouteLineProps) {
  return (
    <>
      {LAYERS.map((layer, index) => (
        <Polyline
          key={layer.color}
          coordinates={coordinates}
          strokeColor={layer.color}
          strokeWidth={layer.width}
          zIndex={zIndex + index}
        />
      ))}
    </>
  );
}
