import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Bell, FileText, LogOut, ShieldCheck, Trash2 } from 'lucide-react-native';
import { Linking, View } from 'react-native';

import { BackHeader } from '@/presentation/components/BackHeader';
import { MenuGroup, MenuRow } from '@/presentation/components/MenuRow';
import { Screen } from '@/presentation/components/Screen';
import { Typography } from '@/presentation/components/Typography';
import { useLogout } from '@/presentation/hooks/useLogout';
import { usePushNotificationsStore } from '@/presentation/store/usePushNotificationsStore';
import { PRIVACY_URL, TERMS_URL } from '@/presentation/utils/legal-links';

type PushState = ReturnType<typeof usePushNotificationsStore.getState>;

function notificationStatus(permission: PushState['permission'], registration: PushState['registration'], errorMessage: string | null): string {
  if (registration === 'error') return errorMessage ?? 'No pudimos activarlas. Tocá para reintentar.';
  if (registration === 'registered') return 'Activadas para las novedades de tus viajes';
  if (registration === 'registering' || permission === 'checking') return 'Comprobando…';
  if (permission === 'denied') return 'Bloqueadas: tocá para abrir los ajustes del teléfono';
  if (permission === 'unavailable') return 'No disponibles en este dispositivo';
  return 'Tocá para activarlas';
}

/** Ajustes: notificaciones, legales, eliminar la cuenta y cerrar sesion. Se abre desde "Mi cuenta". */
export function SettingsScreen() {
  const { logout, isLoggingOut } = useLogout();
  const permission = usePushNotificationsStore((state) => state.permission);
  const registration = usePushNotificationsStore((state) => state.registration);
  const notificationError = usePushNotificationsStore((state) => state.errorMessage);
  const syncNotifications = usePushNotificationsStore((state) => state.sync);

  const onNotifications = () => {
    if (permission === 'denied') {
      void Linking.openSettings();
    } else if (permission !== 'granted' || registration === 'error') {
      void syncNotifications(true);
    }
  };

  return (
    <Screen scrollable contentClassName="gap-8">
      <BackHeader title="Ajustes" />

      <MenuGroup title="Notificaciones">
        <MenuRow
          title="Notificaciones"
          description={notificationStatus(permission, registration, notificationError)}
          icon={Bell}
          loading={registration === 'registering'}
          onPress={onNotifications}
        />
      </MenuGroup>

      <MenuGroup title="Legales">
        <MenuRow
          title="Términos de Servicio"
          description="Las condiciones de uso de Transfer Black"
          icon={FileText}
          onPress={() => void WebBrowser.openBrowserAsync(TERMS_URL)}
        />
        <MenuRow
          title="Política de Privacidad"
          description="Cómo tratamos tus datos personales"
          icon={ShieldCheck}
          onPress={() => void WebBrowser.openBrowserAsync(PRIVACY_URL)}
        />
      </MenuGroup>

      <MenuGroup title="Cuenta">
        <MenuRow title="Cerrar sesión" icon={LogOut} loading={isLoggingOut} onPress={() => void logout()} />
        <MenuRow
          title="Eliminar mi cuenta"
          description="Borra tus datos personales de forma permanente"
          icon={Trash2}
          tone="danger"
          onPress={() => router.push('/delete-account')}
        />
      </MenuGroup>

      <View className="items-center">
        <Typography variant="caption" tone="secondary">
          Transfer Black
        </Typography>
      </View>
    </Screen>
  );
}
