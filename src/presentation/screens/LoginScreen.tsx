import { router } from 'expo-router';
import { Lock, Mail, ShieldCheck, Smartphone } from 'lucide-react-native';
import { Controller } from 'react-hook-form';
import { Pressable, View } from 'react-native';

import { AuthMark } from '@/presentation/components/AuthMark';
import { GlassSurface } from '@/presentation/components/GlassSurface';
import { Screen } from '@/presentation/components/Screen';
import { Typography } from '@/presentation/components/Typography';
import { VIPButton } from '@/presentation/components/VIPButton';
import { VIPTextInput } from '@/presentation/components/VIPTextInput';
import { useLoginForm } from '@/presentation/hooks/useLoginForm';
import { colors } from '@/presentation/theme/colors';
import { emailField } from '@/presentation/utils/auth-form-fields';

export function LoginScreen() {
  const { form, submit, rateLimit } = useLoginForm();
  const {
    control,
    clearErrors,
    formState: { errors, isSubmitting },
  } = form;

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
      <View className="-mx-1 gap-6 pt-8">
        <View className="items-center gap-3.5">
          <View className="flex-row items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3 py-1.5">
            <View className="h-1.5 w-1.5 rounded-full bg-gold" />
            <Typography variant="caption" weight="semibold" tone="accent" className="uppercase tracking-widest">
              Acceso pasajeros
            </Typography>
          </View>

          <AuthMark />

          <View className="items-center gap-2">
            <Typography variant="h2">Iniciar sesión</Typography>
            <View className="flex-row items-center gap-3">
              <View className="h-px w-6 bg-charcoal" />
              <Typography variant="caption" weight="medium" tone="secondary" className="uppercase tracking-wider">
                Bienvenido de nuevo
              </Typography>
              <View className="h-px w-6 bg-charcoal" />
            </View>
          </View>
        </View>

        <GlassSurface className="w-full gap-4 rounded-3xl px-4 py-5">
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <VIPTextInput
                label="Correo electrónico"
                icon={Mail}
                placeholder="Tu correo electrónico"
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
            className="mt-2"
          />
        </GlassSurface>

        {/* Para quien pidio viajes desde el QR (sin contrasena) o la olvido: codigo por SMS. */}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/phone-login')}
          className="min-h-12 flex-row items-center justify-center gap-2 rounded-2xl border border-gold/40 bg-gold/10 px-4 active:opacity-80"
        >
          <Smartphone size={18} color={colors.gold} />
          <Typography weight="semibold" tone="accent">
            Ingresar con mi celular
          </Typography>
        </Pressable>

        <View className="gap-6">
          <View className="flex-row flex-wrap items-center justify-center gap-1">
            <Typography tone="secondary">¿Todavía no tenés cuenta?</Typography>
            {/* replace y no push: ir y volver entre login y registro no debe apilar pantallas. */}
            <Pressable accessibilityRole="link" hitSlop={8} onPress={() => router.replace('/register')}>
              <Typography weight="semibold" tone="accent">
                Crear cuenta
              </Typography>
            </Pressable>
          </View>

          <View className="flex-row items-center justify-center gap-2 border-t border-charcoal pt-4">
            <ShieldCheck size={14} color={colors.gold} />
            <Typography variant="caption" tone="secondary">
              Atención 24/7 · Conexión cifrada
            </Typography>
          </View>
        </View>
      </View>
    </Screen>
  );
}
