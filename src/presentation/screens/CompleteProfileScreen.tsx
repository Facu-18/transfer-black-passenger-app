import type { ReactNode } from 'react';
import { FileText, Info, MapPin, Phone, User } from 'lucide-react-native';
import { Controller } from 'react-hook-form';
import { Pressable, View } from 'react-native';

import type { DocumentType, Gender } from '@/infrastructure/interfaces/auth';
import { BirthDateField } from '@/presentation/components/BirthDateField';
import { BrandLogo } from '@/presentation/components/BrandLogo';
import { Screen } from '@/presentation/components/Screen';
import { Typography } from '@/presentation/components/Typography';
import { VIPButton } from '@/presentation/components/VIPButton';
import { VIPTextInput } from '@/presentation/components/VIPTextInput';
import { useCompleteProfileForm } from '@/presentation/hooks/useCompleteProfileForm';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { colors } from '@/presentation/theme/colors';
import { GlassSurface } from '@/presentation/components/GlassSurface';
import { ARGENTINE_MOBILE_PREFIX } from '@/presentation/utils/phone';

interface Choice<T extends string> {
  label: string;
  value: T;
}

function ChoiceField<T extends string>({
  label,
  value,
  choices,
  error,
  disabled,
  onChange,
}: {
  label: string;
  value: T | undefined;
  choices: Choice<T>[];
  error?: string | undefined;
  disabled: boolean;
  onChange: (value: T) => void;
}) {
  return (
    <View className="gap-2">
      <Typography variant="caption" weight="medium" tone="secondary" className="uppercase tracking-widest">
        {label}
      </Typography>
      <View className="flex-row gap-2">
        {choices.map((choice) => {
          const selected = choice.value === value;
          return (
            <Pressable
              key={choice.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected, disabled }}
              disabled={disabled}
              onPress={() => onChange(choice.value)}
              className={`min-h-12 flex-1 items-center justify-center rounded-2xl border px-2 ${
                selected ? 'border-gold bg-gold/15' : 'border-charcoal bg-field'
              }`}
            >
              <Typography variant="caption" weight="semibold" tone={selected ? 'accent' : 'secondary'}>
                {choice.label}
              </Typography>
            </Pressable>
          );
        })}
      </View>
      {error ? <Typography variant="caption" tone="danger">{error}</Typography> : null}
    </View>
  );
}

const GENDER_CHOICES: Choice<Gender>[] = [
  { label: 'Masculino', value: 'MASCULINO' },
  { label: 'Femenino', value: 'FEMENINO' },
  { label: 'Otro', value: 'OTRO' },
];

const DOCUMENT_CHOICES: Choice<DocumentType>[] = [
  { label: 'DNI', value: 'DNI' },
  { label: 'CUIL', value: 'CUIL' },
];

interface CompleteProfileScreenProps {
  footer?: ReactNode;
  /** Explica por que se interrumpio el pedido de viaje para pedir estos datos. */
  reason?: string;
  /** Se llama despues de guardar bien, por ejemplo para volver al pedido de viaje en curso. */
  onSaved?: () => void;
}

export function CompleteProfileScreen({ footer, reason, onSaved }: CompleteProfileScreenProps) {
  const profileComplete = useAuthStore((state) => state.user?.profileComplete ?? false);
  const { form, submit, wasSaved } = useCompleteProfileForm({ onSaved });
  const { control, formState: { errors, isSubmitting } } = form;

  return (
    <Screen scrollable contentClassName="gap-7">
      <View className="items-center gap-3">
        <BrandLogo size="md" />
        <Typography variant="h2" className="text-center">Mi cuenta</Typography>
        <Typography tone="secondary" className="text-center">
          {profileComplete
            ? 'Mantén tus datos personales actualizados.'
            : 'Completa estos datos para poder solicitar viajes. Tu foto de perfil es opcional.'}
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
          <VIPTextInput label="Teléfono" icon={Phone} prefix={ARGENTINE_MOBILE_PREFIX} placeholder="351 555 0199" value={value}
            onChangeText={onChange} onBlur={onBlur} keyboardType="phone-pad" autoComplete="tel"
            error={errors.phone?.message} editable={!isSubmitting} />
        )} />

        <Controller control={control} name="birthDate" render={({ field: { onChange, onBlur, value } }) => (
          <BirthDateField value={value} onChange={onChange} onBlur={onBlur}
            error={errors.birthDate?.message} disabled={isSubmitting} />
        )} />

        <Controller control={control} name="gender" render={({ field: { onChange, value } }) => (
          <ChoiceField label="Género" value={value} choices={GENDER_CHOICES} error={errors.gender?.message}
            disabled={isSubmitting} onChange={onChange} />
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
          <VIPTextInput label="Dirección" icon={MapPin} placeholder="Calle, número, ciudad" value={value}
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
            Perfil actualizado correctamente.
          </Typography>
        ) : null}

        <VIPButton
          title={profileComplete ? 'Guardar cambios' : 'Guardar y habilitar viajes'}
          loading={isSubmitting}
          onPress={() => void submit()}
        />
      </GlassSurface>

      {footer}
      <View className="h-20" />
    </Screen>
  );
}
