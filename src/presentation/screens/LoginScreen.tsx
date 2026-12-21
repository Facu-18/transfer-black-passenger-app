import { router } from 'expo-router';
import { Lock, Mail } from 'lucide-react-native';
import { useState } from 'react';
import { Controller } from 'react-hook-form';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';

import { AuthHero, AuthTrustNote } from '@/presentation/components/AuthHero';
import { ChannelToggle, type ContactChannel } from '@/presentation/components/ChannelToggle';
import { Screen } from '@/presentation/components/Screen';
import { SmsCodeVerification } from '@/presentation/components/SmsCodeVerification';
import { Typography } from '@/presentation/components/Typography';
import { VIPButton } from '@/presentation/components/VIPButton';
import { VIPTextInput } from '@/presentation/components/VIPTextInput';
import { useLoginForm } from '@/presentation/hooks/useLoginForm';
import { usePhoneLogin } from '@/presentation/hooks/usePhoneLogin';
import { emailField } from '@/presentation/utils/auth-form-fields';

/** Cambio de formulario (correo <-> celular): aparece suave y lo de abajo se acomoda sin saltar. */
const FORM_ENTERING = FadeIn.duration(260);
const FORM_LAYOUT = LinearTransition.duration(260);

/** Rediseno 02, 02.1 y 02.2: correo y contrasena, o codigo por SMS al celular. */
export function LoginScreen() {
  const { form, submit, rateLimit } = useLoginForm();
  const phoneFlow = usePhoneLogin();
  const [channel, setChannel] = useState<ContactChannel>('email');
  const {
    control,
    clearErrors,
    formState: { errors, isSubmitting },
  } = form;
  // Con el SMS enviado, la pantalla pasa al paso del codigo (02.2).
  const codeSent = channel === 'phone' && phoneFlow.phoneE164 !== null;

  // Si ya escribio un correo valido, se lo lleva al paso de recuperacion.
  const goToForgotPassword = () => {
    const typedEmail = emailField.safeParse(form.getValues('email'));
    router.push({
      pathname: '/forgot-password',
      params: typedEmail.success ? { email: typedEmail.data } : {},
    });
  };

  // "Correo o contraseña incorrectos" deja de aplicar en cuanto el usuario corrige un campo.
  const onFieldChange = (onChange: (text: string) => void) => (text: string) => {
    if (errors.root) {
      clearErrors('root');
    }
    onChange(text);
  };

  return (
    <Screen scrollable>
      <AuthHero
        overline={codeSent ? 'Acceso por celular' : 'Transfer Black'}
        onBack={codeSent ? phoneFlow.reset : undefined}
        backLabel="Cambiar celular"
      />

      <Animated.View layout={FORM_LAYOUT} className="mt-1 gap-8">
        <Animated.View key={codeSent ? 'code-title' : 'title'} entering={FORM_ENTERING}>
          <Typography variant="h2">{codeSent ? 'Ingresá el código' : 'Iniciá sesión'}</Typography>
        </Animated.View>

        {codeSent ? null : <ChannelToggle value={channel} onChange={setChannel} disabled={isSubmitting} />}

        {channel === 'phone' ? (
          <Animated.View key="phone" entering={FORM_ENTERING}>
            <SmsCodeVerification
              flow={phoneFlow}
              phoneHint="Te vamos a enviar un código por SMS."
              verifyLabel="Ingresar"
            />
          </Animated.View>
        ) : (
          <Animated.View key="email" entering={FORM_ENTERING} className="gap-4">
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
                  textContentType="username"
                  returnKeyType="next"
                  value={value}
                  onChangeText={onFieldChange(onChange)}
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
                  placeholder="Tu contraseña"
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="current-password"
                  textContentType="password"
                  returnKeyType="done"
                  value={value}
                  onChangeText={onFieldChange(onChange)}
                  onBlur={onBlur}
                  onSubmitEditing={() => void submit()}
                  error={errors.password?.message}
                  editable={!isSubmitting}
                />
              )}
            />

            <Pressable accessibilityRole="link" hitSlop={8} onPress={goToForgotPassword} className="self-end">
              <Typography variant="caption" weight="semibold" tone="accent">
                ¿Olvidaste tu contraseña?
              </Typography>
            </Pressable>

            {rateLimit.message ?? errors.root?.server?.message ? (
              <Typography variant="body" tone="danger" accessibilityLiveRegion="polite" className="text-center">
                {rateLimit.message ?? errors.root?.server?.message}
              </Typography>
            ) : null}

            <VIPButton
              title="Ingresar"
              loading={isSubmitting}
              disabled={rateLimit.isCoolingDown}
              onPress={() => void submit()}
              className="mt-4"
            />
          </Animated.View>
        )}
      </Animated.View>

      <Animated.View layout={FORM_LAYOUT} className="flex-1 justify-end gap-6 pt-10">
        {codeSent ? null : (
          <View className="flex-row flex-wrap items-center justify-center gap-1.5">
            <Typography tone="secondary">¿Todavía no tenés cuenta?</Typography>
            {/* replace y no push: ir y volver entre login y registro no debe apilar pantallas. */}
            <Pressable accessibilityRole="link" hitSlop={8} onPress={() => router.replace('/register')}>
              <Typography weight="semibold" tone="accent">
                Crear cuenta
              </Typography>
            </Pressable>
          </View>
        )}

        <AuthTrustNote text={codeSent ? 'No compartas este código con nadie.' : 'Atención 24/7 · Conexión cifrada'} />
      </Animated.View>
    </Screen>
  );
}
