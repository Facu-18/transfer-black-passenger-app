import type { ReactNode } from 'react';

import { CompleteProfileScreen } from '@/presentation/screens/CompleteProfileScreen';
import { useAuthStore } from '@/presentation/store/useAuthStore';

/**
 * Protege las pantallas que inician un pedido: si a la cuenta le faltan datos,
 * muestra el formulario en el mismo lugar y, al completarlos, la pantalla
 * pedida (con sus parametros).
 *
 * No redirige a proposito. Antes lo hacia `(app)/_layout.tsx` devolviendo un
 * `Redirect` en vez del `Stack`: eso desmonta toda la navegacion privada y
 * pierde su estado, y en iOS la pantalla titilaba sin llegar al formulario.
 */
export function RequireCompleteProfile({ children }: { children: ReactNode }) {
  const profileComplete = useAuthStore((state) => state.user?.profileComplete ?? false);

  if (!profileComplete) {
    return <CompleteProfileScreen reason="Completá tus datos para pedir tu primer viaje." />;
  }

  return <>{children}</>;
}
