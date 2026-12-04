import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { ArrowRight, Check, ChevronLeft, Lock, Mail, Phone, User } from 'lucide-react-native';
import { Controller } from 'react-hook-form';
import { Pressable, View } from 'react-native';

import { AuthMark } from '@/presentation/components/AuthMark';
import { GlassSurface } from '@/presentation/components/GlassSurface';
import { Screen } from '@/presentation/components/Screen';
import { REGISTER_STEPS, StepProgress } from '@/presentation/components/StepProgress';
import { Typography } from '@/presentation/components/Typography';
import { VIPButton } from '@/presentation/components/VIPButton';
import { VIPTextInput } from '@/presentation/components/VIPTextInput';
import { useRegisterPassengerForm } from '@/presentation/hooks/useRegisterPassengerForm';
import { colors } from '@/presentation/theme/colors';
import { PRIVACY_URL, TERMS_URL } from '@/presentation/utils/legal-links';
import { ARGENTINE_MOBILE_PREFIX } from '@/presentation/utils/phone';

const STEP_COPY = {
  1: { title: 'Creá tu cuenta', subtitle: 'Empecemos por cómo te llamás y tu celular.' },
  2: { title: 'Tu acceso', subtitle: 'Con este correo y contraseña vas a ingresar.' },
} as const;

/**
 * Alta de pasajero en pasos, con la barra arriba: 1 tus datos, 2 tu acceso (crea
 * la cuenta) y 3 verificar el correo, que es la pantalla del PIN.
 */
export function RegisterPassengerScreen() {
  const { form, submit, step, next, back } = useRegisterPassengerForm();
  const {
    control,
    formState: { errors, isSubmitting },
  } = form;
  const copy = STEP_COPY[step];

  // Volver: del paso 2 al 1; desde el paso 1, al login.
  const goBack = () => (step === 2 ? back() : router.replace('/login'));

  return (
    <Screen scrollable contentClassName="gap-6">
      <View className="flex-row items-center justify-between">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={step === 2 ? 'Volver a tus datos' : 'Volver al inicio de sesión'}
          hitSlop={8}
          onPress={goBack}
          disabled={isSubmitting}
          className="h-11 w-11 items-center justify-center rounded-full border border-charcoal bg-surface active:opacity-80"
        >
          <ChevronLeft size={22} color={colors.platinum} />
        </Pressable>
        <AuthMark size={44} />
      </View>

      <StepProgress current={step} steps={REGISTER_STEPS} />

      <View className="gap-1.5">
        <Typography variant="h2">{copy.title}</Typography>
        <Typography tone="secondary">{copy.subtitle}</Typography>
      </View>

      <GlassSurface className="w-full gap-4 rounded-3xl px-4 py-5">
        {step === 1 ? (
          <>
            <Controller
              control={control}
              name="fullName"
              render={({ field: { onChange, onBlur, value } }) => (
                <VIPTextInput
                  label="Nombre y apellido"
                  icon={User}
                  placeholder="ej. Alejandro Morales"
                  autoCapitalize="words"
                  autoComplete="name"
                  textContentType="name"
                  returnKeyType="next"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.fullName?.message}
                />
              )}
            />

            <Controller
              control={control}
              name="phone"
              render={({ field: { onChange, onBlur, value } }) => (
                <VIPTextInput
                  label="Celular"
                  icon={Phone}
                  prefix={ARGENTINE_MOBILE_PREFIX}
                  placeholder="351 555 0199"
                  keyboardType="phone-pad"
                  autoComplete="tel"
                  textContentType="telephoneNumber"
                  returnKeyType="next"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  onSubmitEditing={() => void next()}
                  error={errors.phone?.message}
                />
              )}
            />

            <VIPButton title="Continuar" trailingIcon={ArrowRight} onPress={() => void next()} />
          </>
        ) : (
          <>
            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, onBlur, value } }) => (
                <VIPTextInput
                  label="Correo electrónico"
                  icon={Mail}
                  placeholder="tu@correo.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="emailAddress"
                  returnKeyType="next"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.email?.message}
                  editable={!isSubmitting}
                />
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, onBlur, value } }) => (
                <VIPTextInput
                  label="Contraseña"
                  icon={Lock}
                  placeholder="Mínimo 8 caracteres"
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="new-password"
                  textContentType="newPassword"
                  returnKeyType="done"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  onSubmitEditing={() => void submit()}
                  error={errors.password?.message}
                  editable={!isSubmitting}
                />
              )}
            />

            <Controller
              control={control}
              name="acceptedTerms"
              render={({ field: { onChange, value } }) => (
                <View className="gap-2">
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: value }}
                    disabled={isSubmitting}
                    onPress={() => onChange(!value)}
                    className="flex-row items-start gap-3"
                  >
                    <View
                      className={`mt-0.5 h-5 w-5 items-center justify-center rounded-md border ${
                        value ? 'border-gold bg-gold' : errors.acceptedTerms ? 'border-danger' : 'border-ash'
                      }`}
                    >
                      {value ? <Check size={14} color={colors.obsidian} strokeWidth={2} /> : null}
                    </View>
                    <Typography variant="caption" tone="secondary" className="flex-1 leading-5">
                      Acepto los{' '}
                      <Typography
                        variant="caption"
                        weight="semibold"
                        tone="accent"
                        className="underline"
                        onPress={() => void WebBrowser.openBrowserAsync(TERMS_URL)}
                      >
                        Términos de Servicio
                      </Typography>{' '}
                      y la{' '}
                      <Typography
                        variant="caption"
                        weight="semibold"
                        tone="accent"
                        className="underline"
                        onPress={() => void WebBrowser.openBrowserAsync(PRIVACY_URL)}
                      >
                        Política de Privacidad
                      </Typography>
                    </Typography>
                  </Pressable>
                  {errors.acceptedTerms?.message ? (
                    <Typography variant="caption" tone="danger">
                      {errors.acceptedTerms.message}
                    </Typography>
                  ) : null}
                </View>
              )}
            />

            {errors.root?.server?.message ? (
              <Typography variant="body" tone="danger" accessibilityLiveRegion="polite" className="text-center">
                {errors.root.server.message}
              </Typography>
            ) : null}

            <VIPButton title="Crear cuenta" loading={isSubmitting} onPress={() => void submit()} />
          </>
        )}
      </GlassSurface>

      <View className="flex-row flex-wrap items-center justify-center gap-1">
        <Typography tone="secondary">¿Ya tenés cuenta?</Typography>
        {/* replace y no push: ir y volver entre login y registro no debe apilar pantallas. */}
        <Pressable accessibilityRole="link" hitSlop={8} onPress={() => router.replace('/login')}>
          <Typography weight="semibold" tone="accent">
            Iniciar sesión
          </Typography>
        </Pressable>
      </View>
    </Screen>
  );
}
