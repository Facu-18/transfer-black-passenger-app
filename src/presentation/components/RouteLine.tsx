import { Polyline, type LatLng } from 'react-native-maps';

import { colors } from '@/presentation/theme/colors';

interface RouteLineProps {
  coordinates: LatLng[];
  /** Punteada: recorrido todavia sin ruta calculada. */
  dashed?: boolean;
  zIndex?: number;
}

/**
 * Ruta de los mapas: dorado oscuro del metal de la app sobre un borde bronce.
 * Un solo trazo en `gold` plano se ve amarillo sobre el mapa oscuro.
 */
export function RouteLine({ coordinates, dashed = false, zIndex = 1 }: RouteLineProps) {
  const dash = dashed ? [8, 8] : undefined;
  return (
    <>
      <Polyline
        coordinates={coordinates}
        strokeColor={colors.bronze}
        strokeWidth={dashed ? 5 : 7}
        lineDashPattern={dash}
        zIndex={zIndex}
      />
      <Polyline
        coordinates={coordinates}
        strokeColor={colors.goldDeep}
        strokeWidth={dashed ? 3 : 4}
        lineDashPattern={dash}
        zIndex={zIndex + 1}
      />
    </>
  );
}
