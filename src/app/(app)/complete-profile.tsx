import { router, useLocalSearchParams } from 'expo-router';

import { CompleteProfileScreen } from '@/presentation/screens/CompleteProfileScreen';

/** A donde volver tras guardar, segun por donde se interrumpio el pedido de viaje. */
const RETURN_ROUTES = {
  search: '/search',
  guest: '/guest',
  pricing: '/pricing',
} as const;

type ReturnKey = keyof typeof RETURN_ROUTES;

function isReturnKey(value: string | undefined): value is ReturnKey {
  return value !== undefined && value in RETURN_ROUTES;
}

/**
 * Se llega aca cuando el perfil esta incompleto y se intenta pedir un viaje
 * (ver `(app)/_layout.tsx`): faltan datos o el correo verificado. Cuando el
 * perfil queda completo (al guardar o al verificar el correo) se retoma el
 * pedido donde quedo: origen, destino e invitado siguen en `useTripStore`.
 * Mientras falte algo se queda aca: volver al pedido lo traeria de nuevo.
 */
export default function CompleteProfileRoute() {
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();

  return (
    <CompleteProfileScreen
      reason="Completá tus datos para pedir tu primer viaje."
      onSaved={(user) => {
        if (!user.profileComplete) {
          return;
        }
        if (isReturnKey(returnTo)) {
          router.replace(RETURN_ROUTES[returnTo]);
        } else {
          router.back();
        }
      }}
    />
  );
}
