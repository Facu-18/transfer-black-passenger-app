import { Polyline, type LatLng } from 'react-native-maps';

import { colors } from '@/presentation/theme/colors';

interface RouteLineProps {
  coordinates: LatLng[];
  /** Punteada: recorrido todavia sin ruta calculada. */
  dashed?: boolean;
  zIndex?: number;
}

// Mismo metal que la tarjeta de tarifa (degradado electrum): una Polyline no
// admite degradado a lo ancho, asi que va en capas, del borde oscuro al brillo.
const LAYERS = [
  { color: colors.goldDeep, width: 8, dashedWidth: 5 },
  { color: colors.gold, width: 5, dashedWidth: 3 },
  { color: colors.goldLight, width: 1.5, dashedWidth: 1 },
];

/** Ruta de los mapas, en el dorado de la tarjeta de Prioridad. */
export function RouteLine({ coordinates, dashed = false, zIndex = 1 }: RouteLineProps) {
  return (
    <>
      {LAYERS.map((layer, index) => (
        <Polyline
          key={layer.color}
          coordinates={coordinates}
          strokeColor={layer.color}
          strokeWidth={dashed ? layer.dashedWidth : layer.width}
          lineDashPattern={dashed ? [8, 8] : undefined}
          zIndex={zIndex + index}
        />
      ))}
    </>
  );
}
