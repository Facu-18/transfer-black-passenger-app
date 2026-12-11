import { BadgeCheck, CalendarDays, ChevronLeft, ChevronRight, FileText, Info, Mail, MapPin, Pencil, Phone, ShieldCheck, User, Users, type LucideIcon } from 'lucide-react-native';
import { Fragment, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, View } from 'react-native';

import { GlassSurface } from '@/presentation/components/GlassSurface';
import { ProfileFieldEditor, type ProfileField } from '@/presentation/components/ProfileFieldEditor';
import { Typography } from '@/presentation/components/Typography';
import { useProfileAvatar } from '@/presentation/hooks/useProfileAvatar';
import { useSafeInsets } from '@/presentation/hooks/useSafeInsets';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { colors } from '@/presentation/theme/colors';
import { formatPhone } from '@/presentation/utils/phone';
import { formatBirthDate, formatDocument, genderLabel } from '@/presentation/utils/profile-fields';

/** Espacio que ocupa la barra de navegación flotante sobre el contenido. */
const TAB_BAR_SPACE = 112;

interface PersonalInfoScreenProps {
  onBack: () => void;
}

interface Row {
  field: ProfileField;
  label: string;
  icon: LucideIcon;
  value: string | null;
  verified?: boolean;
  /** Sin cargar no frena nada: "Agregar" en gris, no en dorado. */
  optional?: boolean;
}

/**
 * "Datos personales" de Mi cuenta: la foto arriba y cada dato en una fila.
 * Tocar una fila abre su propio editor (`ProfileFieldEditor`) y guarda solo ese
 * dato. Un dato sin cargar se muestra como "Agregar".
 */
export function PersonalInfoScreen({ onBack }: PersonalInfoScreenProps) {
  const insets = useSafeInsets();
  const user = useAuthStore((state) => state.user);
  const { editAvatar, isUpdating: isUpdatingAvatar } = useProfileAvatar();
  const [editing, setEditing] = useState<ProfileField | null>(null);

  if (!user) return null;

  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ') || null;
  const rows: Row[] = [
    { field: 'name', label: 'Nombre', icon: User, value: fullName },
    { field: 'gender', label: 'Género', icon: Users, value: genderLabel(user.gender) },
    { field: 'birthDate', label: 'Fecha de nacimiento', icon: CalendarDays, value: formatBirthDate(user.birthDate) },
    { field: 'document', label: 'Documento', icon: FileText, value: formatDocument(user.documentType, user.documentNumber) },
    { field: 'address', label: 'Dirección', icon: MapPin, value: user.address, optional: true },
  ];
  const contactRows: Row[] = [
    { field: 'phone', label: 'Celular', icon: Phone, value: user.phone ? formatPhone(user.phone) : null, verified: user.phoneVerified },
    { field: 'email', label: 'Correo electrónico', icon: Mail, value: user.email, verified: user.emailVerified },
  ];

  return (
    <View className="flex-1 bg-obsidian">
      <View className="bg-obsidian" style={{ height: insets.top }} />
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-6 px-5"
        contentContainerStyle={{ paddingTop: 16, paddingBottom: TAB_BAR_SPACE + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        <View className="flex-row items-center gap-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver"
            hitSlop={8}
            onPress={onBack}
            className="h-11 w-11 items-center justify-center rounded-full border border-charcoal bg-surface active:opacity-80"
          >
            <ChevronLeft size={22} color={colors.platinum} />
          </Pressable>
          <Typography variant="h2">Datos personales</Typography>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={user.avatarUrl ? 'Cambiar foto de perfil' : 'Agregar foto de perfil (opcional)'}
          accessibilityState={{ busy: isUpdatingAvatar }}
          disabled={isUpdatingAvatar}
          onPress={editAvatar}
          className="self-start active:opacity-80"
        >
          <View className="h-28 w-28 items-center justify-center overflow-hidden rounded-full border-2 border-gold/60 bg-gold/10">
            {user.avatarUrl ? (
              <Image source={{ uri: user.avatarUrl }} className="h-full w-full" resizeMode="cover" />
            ) : (
              <User size={44} color={colors.gold} />
            )}
            {isUpdatingAvatar ? (
              <View className="absolute inset-0 items-center justify-center bg-obsidian/60">
                <ActivityIndicator color={colors.gold} />
              </View>
            ) : null}
          </View>
          <View className="absolute bottom-0 right-0 h-9 w-9 items-center justify-center rounded-full border-2 border-obsidian bg-surface">
            <Pencil size={16} color={colors.gold} />
          </View>
        </Pressable>

        {!user.profileComplete ? (
          <View className="flex-row items-start gap-2 rounded-2xl border border-gold/30 bg-gold/10 px-4 py-3">
            <Info size={16} color={colors.gold} />
            <Typography variant="caption" tone="accent" className="flex-1">
              Completá los datos que dicen &quot;Agregar&quot; y verificá tu correo para poder pedir viajes.
            </Typography>
          </View>
        ) : null}

        <InfoGroup rows={rows} onEdit={setEditing} />
        <InfoGroup title="Contacto" rows={contactRows} onEdit={setEditing} />
      </ScrollView>

      <ProfileFieldEditor field={editing} onClose={() => setEditing(null)} />
    </View>
  );
}

function InfoGroup({ title, rows, onEdit }: { title?: string; rows: Row[]; onEdit: (field: ProfileField) => void }) {
  return (
    <View className="gap-2">
      {title ? (
        <Typography variant="caption" weight="semibold" tone="secondary" className="uppercase tracking-widest">
          {title}
        </Typography>
      ) : null}
      <GlassSurface className="rounded-3xl px-4">
        {rows.map((row, index) => (
          <Fragment key={row.field}>
            {index > 0 ? <View className="ml-[60px] h-px bg-charcoal" /> : null}
            <InfoRow row={row} onPress={() => onEdit(row.field)} />
          </Fragment>
        ))}
      </GlassSurface>
    </View>
  );
}

function InfoRow({ row, onPress }: { row: Row; onPress: () => void }) {
  const { label, icon: Icon, value, verified, optional } = row;
  // Un celular cargado sin verificar se destaca: verificarlo habilita ingresar por SMS.
  const needsVerification = value !== null && verified === false;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value ?? 'sin cargar'}`}
      accessibilityHint="Tocá para editarlo"
      onPress={onPress}
      className="min-h-16 flex-row items-center gap-4 py-3 active:opacity-70"
    >
      <View className="h-11 w-11 items-center justify-center rounded-2xl bg-gold/10">
        <Icon size={20} color={colors.gold} />
      </View>
      <View className="flex-1 gap-0.5">
        <Typography variant="caption" tone="secondary">
          {label}
        </Typography>
        <View className="flex-row items-center gap-1.5">
          <Typography
            variant="bodyLarge"
            weight="semibold"
            tone={value ? 'primary' : optional ? 'secondary' : 'accent'}
            numberOfLines={1}
            className="shrink"
          >
            {value ?? (optional ? 'Agregar (opcional)' : 'Agregar')}
          </Typography>
          {value && verified ? <BadgeCheck size={16} color={colors.gold} accessibilityLabel="Verificado" /> : null}
        </View>
        {needsVerification ? (
          <Typography variant="caption" tone="secondary">
            Sin verificar
          </Typography>
        ) : null}
      </View>
      {needsVerification ? (
        <View className="flex-row items-center gap-1 rounded-full bg-gold px-3 py-1.5">
          <ShieldCheck size={14} color={colors.obsidian} />
          <Typography variant="caption" weight="bold" tone="inverse">
            Verificar
          </Typography>
        </View>
      ) : (
        <ChevronRight size={20} color={colors.ash} />
      )}
    </Pressable>
  );
}
