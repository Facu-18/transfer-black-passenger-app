import { router } from 'expo-router';
import { ShieldAlert } from 'lucide-react-native';
import { useEffect } from 'react';
import { BackHandler, Pressable, View } from 'react-native';

import { GlassSurface } from '@/presentation/components/GlassSurface';
import { Screen } from '@/presentation/components/Screen';
import { Typography } from '@/presentation/components/Typography';
import { VIPButton } from '@/presentation/components/VIPButton';
import { useAccountSuspendedStore } from '@/presentation/store/useAccountSuspendedStore';
import { colors } from '@/presentation/theme/colors';
import { contactWhatsAppHelp } from '@/presentation/utils/whatsapp-services';

/**
 * La cuenta fue suspendida por la administracion: no se puede iniciar sesion
 * ni seguir usando la app. El motivo no se muestra (lo ve solo el admin); el
 * pasajero puede escribirnos para revisarlo.
 */
function goToStart(): void {
  useAccountSuspendedStore.getState().dismiss();
  router.replace('/');
}

export function AccountSuspendedScreen() {

  // Se llega por un Redirect (no hay pantalla anterior): atras vuelve al inicio.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      goToStart();
      return true;
    });
    return () => subscription.remove();
  }, []);

  return (
    <Screen contentClassName="justify-center gap-6">
      <GlassSurface className="items-center gap-4 rounded-3xl px-6 py-10">
        <View className="h-16 w-16 items-center justify-center rounded-full border border-danger/40 bg-danger/10">
          <ShieldAlert size={30} color={colors.danger} />
        </View>
        <Typography variant="h2" className="text-center">
          Tu cuenta está suspendida
        </Typography>
        <Typography tone="secondary" className="text-center">
          Por ahora no podés usar Transfer Black con esta cuenta. Si creés que se trata de un error, escribinos y lo
          revisamos.
        </Typography>
      </GlassSurface>

      <VIPButton title="Escribinos por WhatsApp" onPress={contactWhatsAppHelp} />

      <Pressable accessibilityRole="button" onPress={goToStart} className="items-center py-2 active:opacity-70">
        <Typography weight="semibold" tone="accent">
          Volver al inicio
        </Typography>
      </Pressable>
    </Screen>
  );
}
