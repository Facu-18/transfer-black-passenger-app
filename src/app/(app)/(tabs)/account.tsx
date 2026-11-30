import { ChevronRight, CircleHelp, FileText, MessageCircle, ShieldCheck, Trash2 } from 'lucide-react-native';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Linking, Pressable, ScrollView, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';

import { logoutAction } from '@/core/actions/logout.action';
import { revokePushDeviceAction } from '@/core/actions/revoke-push-device.action';
import { pushDeviceStorage } from '@/infrastructure/storage/push-device-storage';
import { refreshTokenStorage } from '@/infrastructure/storage/refresh-token-storage';
import { ProfileSummaryCard } from '@/presentation/components/ProfileSummaryCard';
import { GlassSurface } from '@/presentation/components/GlassSurface';
import { VisualGradient } from '@/presentation/components/VisualGradient';
import { SecondaryButton } from '@/presentation/components/SecondaryButton';
import { Typography } from '@/presentation/components/Typography';
import { VIPButton } from '@/presentation/components/VIPButton';
import { CompleteProfileScreen } from '@/presentation/screens/CompleteProfileScreen';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { usePushNotificationsStore } from '@/presentation/store/usePushNotificationsStore';
import { useTripStore } from '@/presentation/store/useTripStore';
import { colors } from '@/presentation/theme/colors';
import { PRIVACY_URL, TERMS_URL } from '@/presentation/utils/legal-links';
import { contactWhatsAppHelp } from '@/presentation/utils/whatsapp-services';
import { useProfileAvatar } from '@/presentation/hooks/useProfileAvatar';
import { useSafeInsets } from '@/presentation/hooks/useSafeInsets';

const LOGO = require('../../../../assets/splash-icon.png');

interface AccountActionProps {
  title: string;
  description: string;
  icon: typeof CircleHelp;
  onPress: () => void;
}

function AccountAction({ title, description, icon: Icon, onPress }: AccountActionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      className="flex-row items-center gap-4 overflow-hidden rounded-2xl border border-charcoal bg-surface p-4 active:opacity-80"
    >
      <VisualGradient />
      <View className="h-12 w-12 items-center justify-center rounded-2xl bg-gold/10">
        <Icon size={23} color={colors.gold} />
      </View>
      <View className="flex-1 gap-1">
        <Typography variant="bodyLarge" weight="bold">{title}</Typography>
        <Typography variant="caption" tone="secondary">{description}</Typography>
      </View>
      <ChevronRight size={21} color={colors.ash} />
    </Pressable>
  );
}

/** Misma fila, con los colores de peligro: para la unica accion destructiva de esta pantalla. */
function DestructiveAccountAction({ title, description, icon: Icon, onPress }: AccountActionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      className="flex-row items-center gap-4 overflow-hidden rounded-2xl border border-danger/30 bg-surface p-4 active:opacity-80"
    >
      <VisualGradient tone="sheet" />
      <View className="h-12 w-12 items-center justify-center rounded-2xl bg-danger/10">
        <Icon size={23} color={colors.danger} />
      </View>
      <View className="flex-1 gap-1">
        <Typography variant="bodyLarge" weight="bold" tone="danger">{title}</Typography>
        <Typography variant="caption" tone="secondary">{description}</Typography>
      </View>
      <ChevronRight size={21} color={colors.danger} />
    </Pressable>
  );
}

export default function AccountRoute() {
  const insets = useSafeInsets();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const user = useAuthStore((state) => state.user);
  const { editAvatar, isUpdating: isUpdatingAvatar } = useProfileAvatar();
  const clearSession = useAuthStore((state) => state.clearSession);
  const resetTrip = useTripStore((state) => state.resetTrip);
  const permission = usePushNotificationsStore((state) => state.permission);
  const registration = usePushNotificationsStore((state) => state.registration);
  const notificationError = usePushNotificationsStore((state) => state.errorMessage);
  const syncNotifications = usePushNotificationsStore((state) => state.sync);
  const resetNotifications = usePushNotificationsStore((state) => state.reset);

  const logout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
      const pushDeviceId = await pushDeviceStorage.get();
      if (pushDeviceId) {
        try {
          await revokePushDeviceAction(pushDeviceId);
          await pushDeviceStorage.clear();
        } catch {
          // La revocacion de la sesion sigue siendo prioritaria.
        }
      }

      const refreshToken = await refreshTokenStorage.get();
      if (refreshToken) {
        await logoutAction(refreshToken);
      }
    } catch {
      // Un fallo remoto nunca deja abierta la sesion en este dispositivo.
    } finally {
      try {
        await clearSession();
      } catch {
        // El store limpia la memoria en su finally, incluso si SecureStore falla.
      } finally {
        resetTrip();
        resetNotifications();
        router.replace('/login');
      }
    }
  };

  if (isEditing || !user) {
    return <CompleteProfileScreen onSaved={() => setIsEditing(false)} />;
  }

  return (
    <View className="flex-1 bg-obsidian">
      {/* Franja fija con la altura de la barra de estado: al desplazar, el contenido
          no pasa por debajo de los iconos del sistema. */}
      <View className="bg-obsidian" style={{ height: insets.top }} />
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-4 px-5"
        contentContainerStyle={{ paddingTop: 16, paddingBottom: insets.bottom + 16 }}
        showsVerticalScrollIndicator={false}
      >
      <View className="flex-row items-center gap-3 border-b border-gold/30 pb-4">
        <View className="flex-1 gap-1">
          <Typography variant="caption" weight="semibold" tone="accent" className="uppercase tracking-wider">Transfer Black</Typography>
          <Typography variant="h2">Mi cuenta</Typography>
          <Typography variant="caption" tone="secondary">Gestioná tu perfil y accedé a nuestros canales exclusivos.</Typography>
        </View>
        <Image
          source={LOGO}
          accessibilityRole="image"
          accessibilityLabel="Transfer Black"
          resizeMode="contain"
          className="h-12 w-12"
        />
      </View>

      <ProfileSummaryCard
        user={user}
        onEdit={() => setIsEditing(true)}
        onEditAvatar={editAvatar}
        isUpdatingAvatar={isUpdatingAvatar}
      />

      <GlassSurface tone="benefit" className="gap-3 rounded-2xl p-5" style={{ borderColor: `${colors.gold}66` }}>
        <Typography variant="caption" weight="semibold" tone="accent" className="uppercase tracking-wider">Beneficio empresa</Typography>
        <Typography variant="h2">Activá Transfer Black Empresas</Typography>
        <Typography tone="secondary">Vinculá tu perfil con el beneficio de tu empresa.</Typography>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Activar Transfer Black Empresas"
          onPress={() => router.push('/transfer-black-empresas')}
          className="min-h-12 items-center justify-center rounded-full bg-platinum px-4 py-2 active:opacity-80"
        >
          <Typography tone="inverse" weight="semibold">Vincular empresa</Typography>
        </Pressable>
      </GlassSurface>

      <GlassSurface className="gap-4 rounded-2xl p-4">
        <View className="flex-row items-center gap-3">
          <GlassSurface className="h-11 w-11 items-center justify-center rounded-xl">
            <MessageCircle size={20} color={colors.gold} />
          </GlassSurface>
          <View className="flex-1 gap-1">
            <Typography variant="bodyLarge" weight="semibold">Ayuda</Typography>
            <Typography variant="caption" tone="secondary">Contactanos por WhatsApp</Typography>
          </View>
        </View>
        <SecondaryButton title="Escribir al soporte" accessibilityLabel="Ayuda" icon={MessageCircle} onPress={contactWhatsAppHelp} />
      </GlassSurface>

      <GlassSurface className="gap-3 rounded-2xl p-5">
        <Typography variant="h3">Notificaciones</Typography>
        <Typography tone={registration === 'error' ? 'danger' : 'secondary'}>
          {notificationStatusMessage(permission, registration, notificationError)}
        </Typography>
        {permission !== 'granted' || registration === 'error' ? (
          <VIPButton
            title={permission === 'denied' ? 'Abrir ajustes' : 'Activar notificaciones'}
            loading={registration === 'registering'}
            onPress={() => {
              if (permission === 'denied') {
                void Linking.openSettings();
              } else {
                void syncNotifications(true);
              }
            }}
          />
        ) : null}
      </GlassSurface>

      <View className="gap-3">
        <Typography variant="caption" weight="semibold" tone="secondary" className="uppercase tracking-widest">
          Legales
        </Typography>
        <AccountAction
          title="Términos de Servicio"
          description="Las condiciones de uso de Transfer Black"
          icon={FileText}
          onPress={() => void WebBrowser.openBrowserAsync(TERMS_URL)}
        />
        <AccountAction
          title="Política de Privacidad"
          description="Cómo tratamos tus datos personales"
          icon={ShieldCheck}
          onPress={() => void WebBrowser.openBrowserAsync(PRIVACY_URL)}
        />
      </View>

      <DestructiveAccountAction
        title="Eliminar mi cuenta"
        description="Borra tus datos personales de forma permanente"
        icon={Trash2}
        onPress={() => router.push('/delete-account')}
      />

      <SecondaryButton title="Cerrar sesión" loading={isLoggingOut} onPress={() => void logout()} />
      <View className="h-20" />
      </ScrollView>
    </View>
  );
}

function notificationStatusMessage(
  permission: ReturnType<typeof usePushNotificationsStore.getState>['permission'],
  registration: ReturnType<typeof usePushNotificationsStore.getState>['registration'],
  errorMessage: string | null,
): string {
  if (registration === 'error') return errorMessage ?? 'No pudimos activar las notificaciones.';
  if (registration === 'registered') return 'Están activadas para novedades importantes de tus viajes.';
  if (registration === 'registering' || permission === 'checking') return 'Comprobando el estado…';
  if (permission === 'denied') return 'Están bloqueadas. Podés habilitarlas desde los ajustes del dispositivo.';
  if (permission === 'unavailable') return 'No están disponibles en esta plataforma.';
  return 'Activalas para recibir novedades importantes de tus viajes.';
}
