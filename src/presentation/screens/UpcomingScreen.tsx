import { router } from 'expo-router';
import type { ReactNode } from 'react';

import { BrandLogo } from '@/presentation/components/BrandLogo';
import { GlassSurface } from '@/presentation/components/GlassSurface';
import { Screen } from '@/presentation/components/Screen';
import { Typography } from '@/presentation/components/Typography';
import { VIPButton } from '@/presentation/components/VIPButton';

interface UpcomingScreenProps {
  title: string;
  description: string;
  showBack?: boolean;
  /** Acciones debajo del texto, por ejemplo cerrar sesion. */
  children?: ReactNode;
}

/**
 * Pantalla provisoria para rutas que ya existen en la navegacion pero cuyo
 * ticket todavia no se implemento (actividad, cuenta, cotizacion).
 */
export function UpcomingScreen({ title, description, showBack = false, children }: UpcomingScreenProps) {
  return (
    <Screen scrollable contentClassName="justify-center gap-6">
      <GlassSurface className="items-center gap-4 rounded-2xl p-6">
        <BrandLogo size="md" />
        <Typography variant="h2" className="text-center">
          {title}
        </Typography>
        <Typography tone="secondary" className="text-center">
          {description}
        </Typography>
      </GlassSurface>
      {children}
      {showBack && router.canGoBack() ? <VIPButton title="Volver" onPress={() => router.back()} /> : null}
    </Screen>
  );
}
