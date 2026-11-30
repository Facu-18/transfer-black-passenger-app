import { TriangleAlert } from 'lucide-react-native';
import { View } from 'react-native';

import { colors } from '@/presentation/theme/colors';
import { GlassSurface } from './GlassSurface';

import { SecondaryButton } from './SecondaryButton';
import { Typography } from './Typography';
import { VIPButton } from './VIPButton';
import { useSafeInsets } from '@/presentation/hooks/useSafeInsets';

interface RouteErrorFallbackProps {
  /** Reintenta la misma pantalla, re-montando el componente que tiro el error. */
  onRetry: () => void;
  /** Vuelve a un lugar seguro de la app en vez de insistir con la pantalla rota. */
  onGoHome: () => void;
}

/**
 * Pantalla de respaldo para un `ErrorBoundary` de ruta (ver `src/app/_layout.tsx`
 * y `src/app/(app)/trip/[tripId].tsx`). Sin esto, un error de render en una
 * pantalla tira abajo toda la app en un build de release.
 */
export function RouteErrorFallback({ onRetry, onGoHome }: RouteErrorFallbackProps) {
  const insets = useSafeInsets();

  return (
    <View
      className="flex-1 items-center justify-center gap-4 bg-obsidian px-8"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      <GlassSurface className="h-16 w-16 items-center justify-center rounded-full" style={{ borderColor: colors.danger }}>
        <TriangleAlert size={30} color={colors.danger} />
      </GlassSurface>
      <Typography variant="h3" className="text-center">
        Algo salió mal mostrando tu viaje
      </Typography>
      <Typography tone="secondary" className="text-center">
        Probá de nuevo. Si el problema sigue, volvé al inicio.
      </Typography>
      <GlassSurface className="w-full gap-3 rounded-2xl p-4">
        <VIPButton title="Reintentar" onPress={onRetry} />
        <SecondaryButton title="Ir al inicio" onPress={onGoHome} />
      </GlassSurface>
    </View>
  );
}
