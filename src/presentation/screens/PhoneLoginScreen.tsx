import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AuthHero, AuthTrustNote } from '@/presentation/components/AuthHero';
import { Screen } from '@/presentation/components/Screen';
import { SmsCodeVerification } from '@/presentation/components/SmsCodeVerification';
import { Typography } from '@/presentation/components/Typography';
import { usePhoneLogin } from '@/presentation/hooks/usePhoneLogin';

/**
 * Ingreso con el celular como pantalla propia (rediseno 02.1 / 02.2): la abre el
 * registro cuando ese celular ya tiene cuenta, con el numero cargado. Desde el
 * login, el mismo ingreso vive en la pestana "Celular".
 */
export function PhoneLoginScreen() {
  const flow = usePhoneLogin();
  // Desde el registro, cuando el celular ya tenia cuenta: llega cargado.
  const { phone } = useLocalSearchParams<{ phone?: string }>();
  const codeSent = flow.phoneE164 !== null;
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/login'));

  return (
    <Screen scrollable>
      <AuthHero overline="Acceso por celular" onBack={codeSent ? flow.reset : goBack} />

      <View className="mt-1 gap-8">
        <Animated.View key={codeSent ? 'code' : 'phone'} entering={FadeIn.duration(260)} className="gap-2">
          <Typography variant="h2">{codeSent ? 'Ingresá el código' : 'Ingresá con tu celular'}</Typography>
          {codeSent ? null : (
            <Typography tone="secondary">
              Sin contraseña. Si ya pediste viajes con este celular (también desde el QR), entrás a esa cuenta.
            </Typography>
          )}
        </Animated.View>

        <SmsCodeVerification
          flow={flow}
          initialPhone={phone ?? null}
          phoneHint="Te vamos a enviar un código por SMS."
          verifyLabel="Ingresar"
        />
      </View>

      <View className="flex-1 justify-end gap-6 pt-10">
        {codeSent ? null : (
          <View className="flex-row flex-wrap items-center justify-center gap-1.5">
            <Typography tone="secondary">¿Preferís tu correo?</Typography>
            <Pressable accessibilityRole="link" hitSlop={8} onPress={goBack}>
              <Typography weight="semibold" tone="accent">
                Ingresar con correo
              </Typography>
            </Pressable>
          </View>
        )}
        <AuthTrustNote text={codeSent ? 'No compartas este código con nadie.' : 'Atención 24/7 · Conexión cifrada'} />
      </View>
    </Screen>
  );
}
