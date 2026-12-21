import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ChevronLeft, FileText, Info, MapPin, User } from 'lucide-react-native';
import { Controller } from 'react-hook-form';
import { Pressable, View } from 'react-native';

import type { AuthUser } from '@/infrastructure/interfaces/auth';
import { AccountEmailCard } from '@/presentation/components/AccountEmailCard';
import { AccountPhoneSection } from '@/presentation/components/AccountPhoneSection';
import { BirthDateField } from '@/presentation/components/BirthDateField';
import { AuthMark } from '@/presentation/components/AuthMark';
import { Screen } from '@/presentation/components/Screen';
import { Typography } from '@/presentation/components/Typography';
import { VIPButton } from '@/presentation/components/VIPButton';
import { VIPTextInput } from '@/presentation/components/VIPTextInput';
import { useCompleteProfileForm } from '@/presentation/hooks/useCompleteProfileForm';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { colors } from '@/presentation/theme/colors';
import { GlassSurface } from '@/presentation/components/GlassSurface';
import { phoneValueFromE164 } from '@/presentation/utils/phone';
import { PhoneInput } from '@/presentation/components/PhoneInput';
import { appAlert } from '@/presentation/utils/app-alert';
import { ChoiceField } from '@/presentation/components/ChoiceField';
import {
  ADDRESS_LABEL,
  DOCUMENT_CHOICES,
  GENDER_CHOICES,
  GENDER_WARNING,
  genderChangeMessage,
} from '@/presentation/utils/profile-fields';

interface CompleteProfileScreenProps {
  footer?: ReactNode;
  /** Explica por que se interrumpio el pedido de viaje para pedir estos datos. */
  reason?: string;
  /**
   * Se llama despues de guardar bien o de verificar el correo, con el perfil
   * actualizado: el pedido de viaje se retoma solo si `profileComplete`.
   */
  onSaved?: (user: AuthUser) => void;
  /** Salir sin guardar. Por defecto vuelve a la pantalla anterior. */
  onBack?: () => void;
}

function goBackDefault() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/home');
  }
}

export function CompleteProfileScreen({ footer, reason, onSaved, onBack = goBackDefault }: CompleteProfileScreenProps) {
  const profileComplete = useAuthStore((state) => state.user?.profileComplete ?? false);
  // Correo o celular verificado: cualquiera de los dos habilita pedir viajes.
  const identityVerified = useAuthStore((state) => (state.user?.emailVerified || state.user?.phoneVerified) ?? false);
  const phoneVerified = useAuthStore((state) => state.user?.phoneVerified ?? false);
  const { form, submit, wasSaved } = useCompleteProfileForm({ onSaved });
  const { control, formState: { errors, isSubmitting } } = form;
  const typedPhone = form.watch('phone');
  const savedGender = useAuthStore((state) => state.user?.gender ?? null);
  const hasFemaleDriver = useAuthStore((state) => state.user?.tripPreferences.includes('female_driver') ?? false);

  // Cambiar un genero ya cargado pide confirmacion, con el mismo aviso.
  const save = () => {
    const gender = form.getValues('gender');
    if (savedGender && gender !== savedGender) {
      // "Chofer mujer" es solo para pasajeras: el backend la borra al cambiar a otro genero.
      appAlert('¿Cambiar tu género?', genderChangeMessage(hasFemaleDriver, gender), [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Cambiar', onPress: () => void submit() },
      ]);
      return;
    }
    void submit();
  };

  return (
    <Screen scrollable contentClassName="gap-7">
      <View className="flex-row items-center justify-between">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver sin guardar"
          hitSlop={8}
          onPress={onBack}
          disabled={isSubmitting}
          className="h-11 w-11 items-center justify-center rounded-full border border-charcoal bg-surface active:opacity-80"
        >
          <ChevronLeft size={22} color={colors.platinum} />
        </Pressable>
        <AuthMark size={44} />
      </View>

      <View className="items-center gap-3">
        <Typography variant="h2" className="text-center">Datos personales</Typography>
        <Typography tone="secondary" className="text-center">
          {profileComplete
            ? 'Mantén tus datos personales actualizados.'
            : 'Completa estos datos y verificá tu correo para poder solicitar viajes. La foto y la dirección son opcionales.'}
        </Typography>
      </View>

      {reason ? (
        <View className="flex-row items-start gap-2 rounded-2xl border border-gold/30 bg-gold/10 px-4 py-3">
          <Info size={16} color={colors.gold} />
          <Typography variant="caption" tone="accent" className="flex-1">
            {reason}
          </Typography>
        </View>
      ) : null}

      {/* Para pedir un viaje hace falta el correo o el celular verificado; el correo sirve igual para recibos. */}
      <AccountEmailCard onVerified={(user) => onSaved?.(user)} />

      <GlassSurface className="gap-4 rounded-2xl p-5">
        <Controller control={control} name="firstName" render={({ field: { onChange, onBlur, value } }) => (
          <VIPTextInput label="Nombre" icon={User} value={value} onChangeText={onChange} onBlur={onBlur}
            autoCapitalize="words" autoComplete="given-name" error={errors.firstName?.message} editable={!isSubmitting} />
        )} />

        <Controller control={control} name="lastName" render={({ field: { onChange, onBlur, value } }) => (
          <VIPTextInput label="Apellido" icon={User} value={value} onChangeText={onChange} onBlur={onBlur}
            autoCapitalize="words" autoComplete="family-name" error={errors.lastName?.message} editable={!isSubmitting} />
        )} />

        <Controller control={control} name="phone" render={({ field: { onChange, onBlur, value } }) => (
          <PhoneInput label="Teléfono" value={value} onChange={onChange} onBlur={onBlur}
            // Un celular verificado identifica a la cuenta: se cambia solo verificando el nuevo.
            error={errors.phone?.message} editable={!isSubmitting && !phoneVerified} />
        )} />
        <AccountPhoneSection
          typedPhone={typedPhone}
          onVerified={(phoneE164) => form.setValue('phone', phoneValueFromE164(phoneE164), { shouldValidate: true })}
        />

        <Controller control={control} name="birthDate" render={({ field: { onChange, onBlur, value } }) => (
          <BirthDateField value={value} onChange={onChange} onBlur={onBlur}
            error={errors.birthDate?.message} disabled={isSubmitting} />
        )} />

        <Controller control={control} name="gender" render={({ field: { onChange, value } }) => (
          <View className="gap-2">
            <ChoiceField label="Género" value={value} choices={GENDER_CHOICES} error={errors.gender?.message}
              disabled={isSubmitting} onChange={onChange} />
            <View className="flex-row items-start gap-2">
              <Info size={14} color={colors.ash} />
              <Typography variant="caption" tone="secondary" className="flex-1">
                {GENDER_WARNING}
              </Typography>
            </View>
          </View>
        )} />

        <Controller control={control} name="documentType" render={({ field: { onChange, value } }) => (
          <ChoiceField label="Tipo de documento" value={value} choices={DOCUMENT_CHOICES}
            error={errors.documentType?.message} disabled={isSubmitting} onChange={onChange} />
        )} />

        <Controller control={control} name="documentNumber" render={({ field: { onChange, onBlur, value } }) => (
          <VIPTextInput label="Número de documento" icon={FileText} value={value} onChangeText={onChange}
            onBlur={onBlur} keyboardType="number-pad" error={errors.documentNumber?.message} editable={!isSubmitting} />
        )} />

        <Controller control={control} name="address" render={({ field: { onChange, onBlur, value } }) => (
          <VIPTextInput label={ADDRESS_LABEL} icon={MapPin} placeholder="Calle, número, ciudad" value={value}
            onChangeText={onChange} onBlur={onBlur} autoCapitalize="words" autoComplete="street-address"
            error={errors.address?.message} editable={!isSubmitting} />
        )} />

        {errors.root?.server?.message ? (
          <Typography tone="danger" className="text-center" accessibilityLiveRegion="polite">
            {errors.root.server.message}
          </Typography>
        ) : null}

        {wasSaved ? (
          <Typography tone="accent" className="text-center" accessibilityLiveRegion="polite">
            {profileComplete || identityVerified
              ? 'Perfil actualizado correctamente.'
              : 'Datos guardados. Verificá tu correo para poder pedir viajes.'}
          </Typography>
        ) : null}

        <VIPButton
          title={profileComplete ? 'Guardar cambios' : 'Guardar y habilitar viajes'}
          loading={isSubmitting}
          onPress={save}
        />
      </GlassSurface>

      {footer}
      <View className="h-20" />
    </Screen>
  );
}
