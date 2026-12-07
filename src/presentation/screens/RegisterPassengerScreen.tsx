import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { ArrowRight, BadgeCheck, Check, ChevronLeft, Lock, Mail, User } from 'lucide-react-native';
import { Controller } from 'react-hook-form';
import { Pressable, View } from 'react-native';

import { AuthMark } from '@/presentation/components/AuthMark';
import { GlassSurface } from '@/presentation/components/GlassSurface';
import { PhoneInput } from '@/presentation/components/PhoneInput';
import { Screen } from '@/presentation/components/Screen';
import { REGISTER_STEPS, StepProgress } from '@/presentation/components/StepProgress';
import { Typography } from '@/presentation/components/Typography';
import { VIPButton } from '@/presentation/components/VIPButton';
import { VIPTextInput } from '@/presentation/components/VIPTextInput';
import { useRegisterPassengerForm } from '@/presentation/hooks/useRegisterPassengerForm';
import { colors } from '@/presentation/theme/colors';
import { PRIVACY_URL, TERMS_URL } from '@/presentation/utils/legal-links';
import { formatPhone } from '@/presentation/utils/phone';

const STEP_COPY = {
  1: { title: 'Creá tu cuenta', subtitle: 'Empecemos por cómo te llamás y tu celular.' },
  verified: { title: 'Creá tu cuenta', subtitle: 'No encontramos una cuenta con tu celular. Completá tus datos para crearla.' },
  2: { title: 'Tu acceso', subtitle: 'Con este correo y contraseña vas a ingresar.' },
} as const;

/** Lleva a "Ingresar con mi celular" con el numero ya cargado. */
function PhoneLoginLink({ onPress }: { onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" hitSlop={8} onPress={onPress} className="flex-row items-center gap-1 self-start">
      <Typography variant="caption" weight="semibold" tone="accent" className="underline">
        Ingresar con mi celular
      </Typography>
      <ArrowRight size={14} color={colors.gold} />
    </Pressable>
  );
}

/**
 * Alta de pasajero en pasos, con la barra arriba: 1 tus datos, 2 tu acceso (crea
 * la cuenta) y 3 verificar el correo, que es la pantalla del PIN. Si llega desde
 * "Ingresar con mi celular" sin cuenta, el celular ya viene validado.
 */
export function RegisterPassengerScreen() {
  const { form, submit, step, next, back, isCheckingPhone, phoneTaken, smsCodeExpired, verifiedPhone, goToPhoneLogin } =
    useRegisterPassengerForm();
  const {
    control,
    formState: { errors, isSubmitting },
  } = form;
  const copy = step === 1 && verifiedPhone ? STEP_COPY.verified : STEP_COPY[step];

  // Volver: del paso 2 al 1; desde el paso 1, al login.
  // Con el celular ya validado, el paso 1 vuelve al ingreso con el celular.
  const goBack = () => (step === 2 ? back() : verifiedPhone ? goToPhoneLogin() : router.replace('/login'));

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

            {verifiedPhone ? (
              <View className="gap-2">
                <Typography variant="caption" weight="medium" tone="secondary" className="uppercase tracking-widest">
                  Celular
                </Typography>
                <View className="min-h-[52px] flex-row items-center gap-3 rounded-2xl border border-charcoal bg-field px-4">
                  <BadgeCheck size={18} color={colors.gold} />
                  <Typography weight="semibold" className="flex-1">
                    {formatPhone(verifiedPhone)}
                  </Typography>
                  <Typography variant="caption" tone="accent">
                    Verificado
                  </Typography>
                </View>
              </View>
            ) : (
              <Controller
                control={control}
                name="phone"
                render={({ field: { onChange, onBlur, value } }) => (
                  <View className="gap-2">
                    <PhoneInput
                      value={value}
                      onChange={(phone) => {
                        onChange(phone);
                        if (errors.phone) form.clearErrors('phone');
                      }}
                      onBlur={onBlur}
                      onSubmitEditing={() => void next()}
                      error={errors.phone?.message}
                      editable={!isCheckingPhone}
                    />
                    {phoneTaken ? <PhoneLoginLink onPress={goToPhoneLogin} /> : null}
                  </View>
                )}
              />
            )}

            <VIPButton
              title="Continuar"
              trailingIcon={ArrowRight}
              loading={isCheckingPhone}
              onPress={() => void next()}
            />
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
              <View className="items-center gap-2">
                <Typography variant="body" tone="danger" accessibilityLiveRegion="polite" className="text-center">
                  {errors.root.server.message}
                </Typography>
                {smsCodeExpired ? <PhoneLoginLink onPress={goToPhoneLogin} /> : null}
              </View>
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
