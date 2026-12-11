import { router } from 'expo-router';
import { Building2, KeyRound, MessageCircle, Settings, SlidersHorizontal, Star, User, UserPen } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, Image, Pressable, ScrollView, View } from 'react-native';

import { MenuGroup, MenuRow } from '@/presentation/components/MenuRow';
import { Typography } from '@/presentation/components/Typography';
import { VisualGradient } from '@/presentation/components/VisualGradient';
import { useProfileAvatar } from '@/presentation/hooks/useProfileAvatar';
import { useSafeInsets } from '@/presentation/hooks/useSafeInsets';
import { CompleteProfileScreen } from '@/presentation/screens/CompleteProfileScreen';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { colors } from '@/presentation/theme/colors';
import { formatPhone } from '@/presentation/utils/phone';
import { summarizeTripPreferences } from '@/presentation/utils/trip-preferences';
import { contactWhatsAppHelp } from '@/presentation/utils/whatsapp-services';

/** Espacio que ocupa la barra de navegación flotante sobre el contenido. */
const TAB_BAR_SPACE = 112;

/**
 * "Mi cuenta": el perfil del pasajero en una tarjeta, arriba, y un menu corto en superficies de vidrio. Lo
 * que se usa poco (notificaciones, legales, eliminar la cuenta y cerrar sesion)
 * vive en Ajustes.
 */
export function AccountScreen() {
  const insets = useSafeInsets();
  const [isEditing, setIsEditing] = useState(false);
  const user = useAuthStore((state) => state.user);
  const { editAvatar, isUpdating: isUpdatingAvatar } = useProfileAvatar();

  // Datos personales se abre dentro de la pestaña: el boton atras de Android lo cierra.
  useEffect(() => {
    if (!isEditing) {
      return undefined;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setIsEditing(false);
      return true;
    });
    return () => subscription.remove();
  }, [isEditing]);

  if (isEditing || !user) {
    return <CompleteProfileScreen onSaved={() => setIsEditing(false)} onBack={() => setIsEditing(false)} />;
  }

  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ') || 'Tu perfil';
  // Una cuenta que entro con el celular no tiene correo hasta que lo carga.
  const contact = user.email ?? (user.phone ? formatPhone(user.phone) : null);
  const rating = user.ratingCount > 0 ? user.ratingAverage.toFixed(1) : null;

  return (
    <View className="flex-1 bg-obsidian">
      {/* Franja con la altura de la barra de estado: al desplazar, nada pasa por debajo. */}
      <View className="bg-obsidian" style={{ height: insets.top }} />
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-6 px-5"
        contentContainerStyle={{ paddingTop: 16, paddingBottom: TAB_BAR_SPACE + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-start justify-between gap-4">
          <View className="flex-1 gap-1">
            <Typography variant="caption" weight="semibold" tone="accent" className="uppercase tracking-widest">
              Transfer Black
            </Typography>
            <Typography variant="h2">Mi cuenta</Typography>
            <Typography tone="secondary">Tus datos, preferencias y ayuda.</Typography>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ajustes"
            hitSlop={8}
            onPress={() => router.push('/settings')}
            className="h-11 w-11 items-center justify-center rounded-full border border-charcoal bg-surface active:opacity-80"
          >
            <Settings size={20} color={colors.platinum} />
          </Pressable>
        </View>

        {/* Perfil en una tarjeta: foto, nombre, contacto y calificacion. */}
        <View className="items-center gap-3 overflow-hidden rounded-3xl border border-gold/40 p-5">
          <VisualGradient tone="benefit" />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={user.avatarUrl ? 'Cambiar foto de perfil' : 'Agregar foto de perfil (opcional)'}
            accessibilityState={{ busy: isUpdatingAvatar }}
            disabled={isUpdatingAvatar}
            onPress={editAvatar}
            className="active:opacity-80"
          >
            <View className="h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-gold/60 bg-gold/10">
              {user.avatarUrl ? (
                <Image source={{ uri: user.avatarUrl }} className="h-full w-full" resizeMode="cover" />
              ) : (
                <User size={40} color={colors.gold} />
              )}
              {isUpdatingAvatar ? (
                <View className="absolute inset-0 items-center justify-center bg-obsidian/60">
                  <ActivityIndicator color={colors.gold} />
                </View>
              ) : null}
            </View>
          </Pressable>

          <View className="items-center gap-1">
            <Typography variant="h3" className="text-center" numberOfLines={1}>
              {fullName}
            </Typography>
            {contact ? (
              <Typography variant="caption" tone="secondary" numberOfLines={1}>
                {contact}
              </Typography>
            ) : null}
          </View>

          <View className="flex-row items-center gap-1.5 rounded-full border border-charcoal px-3 py-1">
            <Star size={14} color={colors.gold} fill={rating ? colors.gold : 'transparent'} />
            <Typography variant="caption" weight="semibold" tone="accent">
              {rating ?? 'Nuevo'}
            </Typography>
            {rating ? (
              <Typography variant="caption" tone="secondary">
                · {user.ratingCount} {user.ratingCount === 1 ? 'calificación' : 'calificaciones'}
              </Typography>
            ) : null}
          </View>
        </View>

        <MenuGroup>
          <MenuRow
            title="Datos personales"
            description={user.profileComplete ? 'Nombre, documento, correo y celular' : 'Completalos para pedir viajes'}
            icon={UserPen}
            onPress={() => setIsEditing(true)}
          />
          <MenuRow
            title="Preferencias de viaje"
            description={summarizeTripPreferences(user.tripPreferences)}
            icon={SlidersHorizontal}
            onPress={() => router.push('/trip-preferences')}
          />
          <MenuRow
            title="PIN de abordaje"
            description={user.boardingPinEnabled ? 'Activado: tu chofer te lo pide al subir' : 'Desactivado'}
            icon={KeyRound}
            onPress={() => router.push('/boarding-pin')}
          />
          <MenuRow
            title="Transfer Black Empresas"
            description="Vinculá el beneficio de tu empresa"
            icon={Building2}
            onPress={() => router.push('/transfer-black-empresas')}
          />
          <MenuRow title="Ayuda" description="Escribinos por WhatsApp" icon={MessageCircle} onPress={contactWhatsAppHelp} />
        </MenuGroup>
      </ScrollView>
    </View>
  );
}
