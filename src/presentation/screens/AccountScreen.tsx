import { router } from 'expo-router';
import {
  Building2,
  Camera,
  ChevronRight,
  Headset,
  KeyRound,
  Settings,
  SlidersHorizontal,
  Star,
  User,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, BackHandler, Image, Pressable, ScrollView, View } from 'react-native';

import { Typography } from '@/presentation/components/Typography';
import { VisualGradient } from '@/presentation/components/VisualGradient';
import { useProfileAvatar } from '@/presentation/hooks/useProfileAvatar';
import { useSafeInsets } from '@/presentation/hooks/useSafeInsets';
import { PersonalInfoScreen } from '@/presentation/screens/PersonalInfoScreen';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { colors } from '@/presentation/theme/colors';
import { formatPhone } from '@/presentation/utils/phone';
import { TRIP_PREFERENCE_INFO } from '@/presentation/utils/trip-preferences';
import { contactWhatsAppHelp } from '@/presentation/utils/whatsapp-services';

/** Espacio que ocupa la barra de navegación flotante sobre el contenido. */
const TAB_BAR_SPACE = 112;

/**
 * "Mi cuenta", con la misma estructura que el perfil de la app del conductor:
 * identidad arriba (foto, nombre y contacto) y debajo tarjetas en grilla
 * (calificacion, datos personales, preferencias, empresas, PIN y ayuda). Lo que
 * se usa poco (notificaciones, legales, eliminar la cuenta y cerrar sesion) vive
 * en Ajustes.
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
    return <PersonalInfoScreen onBack={() => setIsEditing(false)} />;
  }

  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ') || 'Tu perfil';
  // Una cuenta que entro con el celular no tiene correo hasta que lo carga.
  const contact = user.email ?? (user.phone ? formatPhone(user.phone) : null);
  const hasRating = user.ratingCount > 0;

  return (
    <View className="flex-1 bg-obsidian">
      {/* Franja con la altura de la barra de estado: al desplazar, nada pasa por debajo. */}
      <View className="bg-obsidian" style={{ height: insets.top }} />
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-4 px-5"
        contentContainerStyle={{ paddingTop: 12, paddingBottom: TAB_BAR_SPACE + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center justify-between">
          <Typography variant="h3">Mi cuenta</Typography>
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

        {/* Identidad: foto con camara para cambiarla, rol, nombre y contacto. */}
        <View className="flex-row items-center gap-4 py-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={user.avatarUrl ? 'Cambiar foto de perfil' : 'Agregar foto de perfil (opcional)'}
            accessibilityState={{ busy: isUpdatingAvatar }}
            disabled={isUpdatingAvatar}
            onPress={editAvatar}
            className="active:opacity-80"
          >
            <View className="h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-gold/60 bg-gold/10">
              {user.avatarUrl ? (
                <Image source={{ uri: user.avatarUrl }} className="h-full w-full" resizeMode="cover" />
              ) : (
                <User size={34} color={colors.gold} />
              )}
              {isUpdatingAvatar ? (
                <View className="absolute inset-0 items-center justify-center bg-obsidian/60">
                  <ActivityIndicator color={colors.gold} />
                </View>
              ) : null}
            </View>
            <View className="absolute bottom-0 right-0 h-7 w-7 items-center justify-center rounded-full border-2 border-obsidian bg-gold">
              <Camera size={13} color={colors.obsidian} />
            </View>
          </Pressable>
          <View className="flex-1 gap-0.5">
            <Typography variant="caption" weight="semibold" tone="accent" className="uppercase tracking-widest">
              Pasajero · Transfer Black
            </Typography>
            <Typography variant="h3" numberOfLines={1}>
              {fullName}
            </Typography>
            {contact ? (
              <Typography variant="caption" tone="secondary" numberOfLines={1}>
                {contact}
              </Typography>
            ) : null}
          </View>
        </View>

        {/* Calificacion y datos personales, lado a lado. */}
        <View className="flex-row gap-3">
          <Tile eyebrow="Calificación">
            <View className="flex-row items-center gap-1.5">
              <Typography variant="h2" tone="accent">
                {hasRating ? user.ratingAverage.toFixed(1).replace('.', ',') : 'Nuevo'}
              </Typography>
              {hasRating ? <Star size={18} color={colors.gold} fill={colors.gold} /> : null}
            </View>
            <Typography variant="caption" tone="secondary">
              {hasRating
                ? `${user.ratingCount} ${user.ratingCount === 1 ? 'evaluación' : 'evaluaciones'}`
                : 'Todavía sin evaluaciones'}
            </Typography>
          </Tile>
          <Tile
            eyebrow="Datos personales"
            tone={user.profileComplete ? 'benefit' : 'surface'}
            highlighted={!user.profileComplete}
            onPress={() => setIsEditing(true)}
          >
            <Typography variant="bodyLarge" weight="bold" tone="accent">
              {user.profileComplete ? 'Completos' : 'Completalos'}
            </Typography>
            <Typography variant="caption" tone="secondary">
              {user.profileComplete ? 'Nombre, documento y contacto' : 'Hacen falta para pedir viajes'}
            </Typography>
          </Tile>
        </View>

        <PreferencesCard preferences={user.tripPreferences} />

        {/* Empresas: tarjeta destacada, como "Beneficios" en el conductor. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Transfer Black Empresas"
          onPress={() => router.push('/transfer-black-empresas')}
          className="flex-row items-center gap-4 overflow-hidden rounded-3xl border border-gold/40 p-4 active:opacity-80"
        >
          <VisualGradient tone="benefit" />
          <View className="h-11 w-11 items-center justify-center rounded-2xl bg-gold/15">
            <Building2 size={20} color={colors.gold} />
          </View>
          <View className="flex-1 gap-0.5">
            <View className="flex-row items-center gap-2">
              <Typography weight="semibold">Transfer Black Empresas</Typography>
              <Badge label="Empresas" />
            </View>
            <Typography variant="caption" tone="secondary">
              Vinculá el beneficio de tu empresa y viajá con su saldo
            </Typography>
          </View>
          <ChevronRight size={20} color={colors.gold} />
        </Pressable>

        <View className="flex-row gap-3">
          <ActionTile
            icon={KeyRound}
            title="PIN de abordaje"
            description="Tu chofer te lo pide al subir"
            badge={user.boardingPinEnabled ? 'Activo' : 'Inactivo'}
            badgeMuted={!user.boardingPinEnabled}
            onPress={() => router.push('/boarding-pin')}
          />
          <ActionTile
            icon={Headset}
            title="Ayuda"
            description="Escribinos por WhatsApp"
            badge="24/7"
            badgeMuted
            onPress={contactWhatsAppHelp}
          />
        </View>
      </ScrollView>
    </View>
  );
}

interface TileProps {
  eyebrow: string;
  children: ReactNode;
  tone?: 'surface' | 'benefit';
  /** Borde dorado: algo que el pasajero tiene que resolver. */
  highlighted?: boolean;
  onPress?: () => void;
}

/** Tarjeta de la grilla: titulo chico arriba y contenido; con `onPress`, una flecha. */
function Tile({ eyebrow, children, tone = 'surface', highlighted = false, onPress }: TileProps) {
  const body = (
    <>
      <VisualGradient tone={tone} />
      <View className="flex-row items-center justify-between">
        <Typography variant="caption" weight="semibold" tone="secondary" className="uppercase tracking-widest">
          {eyebrow}
        </Typography>
        {onPress ? <ChevronRight size={16} color={colors.ash} /> : null}
      </View>
      <View className="mt-auto gap-0.5">{children}</View>
    </>
  );
  const className = `min-h-32 flex-1 gap-3 overflow-hidden rounded-3xl border p-4 ${
    highlighted || tone === 'benefit' ? 'border-gold/40' : 'border-charcoal'
  }`;

  if (!onPress) {
    return <View className={className}>{body}</View>;
  }
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={eyebrow} onPress={onPress} className={`${className} active:opacity-80`}>
      {body}
    </Pressable>
  );
}

function Badge({ label, muted = false }: { label: string; muted?: boolean }) {
  return (
    <View className={`rounded-full border px-2 py-0.5 ${muted ? 'border-charcoal bg-field' : 'border-gold/40 bg-gold/15'}`}>
      <Typography variant="caption" weight="semibold" tone={muted ? 'secondary' : 'accent'} className="uppercase">
        {label}
      </Typography>
    </View>
  );
}

interface ActionTileProps {
  icon: LucideIcon;
  title: string;
  description: string;
  badge: string;
  badgeMuted?: boolean;
  onPress: () => void;
}

function ActionTile({ icon: Icon, title, description, badge, badgeMuted = false, onPress }: ActionTileProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={description}
      onPress={onPress}
      className="min-h-32 flex-1 gap-3 overflow-hidden rounded-3xl border border-charcoal p-4 active:opacity-80"
    >
      <VisualGradient tone="surface" />
      <View className="flex-row items-center justify-between">
        <Icon size={20} color={colors.gold} />
        <Badge label={badge} muted={badgeMuted} />
      </View>
      <View className="mt-auto gap-0.5">
        <Typography weight="semibold">{title}</Typography>
        <Typography variant="caption" tone="secondary">
          {description}
        </Typography>
      </View>
    </Pressable>
  );
}

/** Preferencias activas con su icono, como la tarjeta del vehiculo en el conductor. */
function PreferencesCard({ preferences }: { preferences: (keyof typeof TRIP_PREFERENCE_INFO)[] }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Preferencias de viaje"
      onPress={() => router.push('/trip-preferences')}
      className="gap-3 overflow-hidden rounded-3xl border border-charcoal p-4 active:opacity-80"
    >
      <VisualGradient tone="surface" />
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <SlidersHorizontal size={14} color={colors.ash} />
          <Typography variant="caption" weight="semibold" tone="secondary" className="uppercase tracking-widest">
            Preferencias de viaje
          </Typography>
        </View>
        {preferences.length > 0 ? <Badge label={preferences.length === 1 ? '1 activa' : `${preferences.length} activas`} /> : <ChevronRight size={16} color={colors.ash} />}
      </View>
      {preferences.length > 0 ? (
        <View className="flex-row flex-wrap gap-2">
          {preferences.map((code) => {
            const { label, icon: Icon } = TRIP_PREFERENCE_INFO[code];
            return (
              <View key={code} className="flex-row items-center gap-1.5 rounded-full border border-charcoal bg-field px-3 py-1.5">
                <Icon size={14} color={colors.gold} />
                <Typography variant="caption" weight="semibold">
                  {label}
                </Typography>
              </View>
            );
          })}
        </View>
      ) : (
        <View className="items-center rounded-2xl border border-dashed border-charcoal px-4 py-4">
          <Typography variant="caption" tone="secondary" className="text-center">
            Elegí aire, mascota o charla: tu chofer las ve antes de buscarte
          </Typography>
        </View>
      )}
    </Pressable>
  );
}
