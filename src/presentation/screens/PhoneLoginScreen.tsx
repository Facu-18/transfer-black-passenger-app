import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, Smartphone } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { GlassSurface } from '@/presentation/components/GlassSurface';
import { Screen } from '@/presentation/components/Screen';
import { SmsCodeVerification } from '@/presentation/components/SmsCodeVerification';
import { Typography } from '@/presentation/components/Typography';
import { usePhoneLogin } from '@/presentation/hooks/usePhoneLogin';
import { colors } from '@/presentation/theme/colors';

export function PhoneLoginScreen() {
  const flow = usePhoneLogin();
  // Desde el registro, cuando el celular ya tenia cuenta: llega cargado.
  const { phone } = useLocalSearchParams<{ phone?: string }>();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/login'));

  return (
    <Screen scrollable contentClassName="gap-8">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Volver"
        hitSlop={8}
        onPress={goBack}
        className="h-11 w-11 items-center justify-center rounded-full border border-charcoal bg-surface active:opacity-80"
      >
        <ChevronLeft size={22} color={colors.platinum} />
      </Pressable>

      <View className="items-center gap-6">
        <View className="h-24 w-24 items-center justify-center rounded-full border border-gold/40 bg-gold/10">
          <Smartphone size={44} color={colors.gold} />
        </View>
        <View className="items-center gap-3">
          <Typography variant="h2" className="text-center">
            Ingresar con mi celular
          </Typography>
          <Typography tone="secondary" className="text-center leading-6">
            Te mandamos un código por SMS, sin contraseña. Si ya pediste viajes con este celular (también
            desde el QR) entrás a esa cuenta; si no, creás tu cuenta con el celular ya validado.
          </Typography>
        </View>
      </View>

      <GlassSurface className="rounded-3xl px-4 py-5">
        <SmsCodeVerification flow={flow} initialPhone={phone ?? null} verifyLabel="Ingresar" />
      </GlassSurface>

      <View className="flex-row flex-wrap items-center justify-center gap-1">
        <Typography tone="secondary">¿Preferís tu correo?</Typography>
        <Pressable accessibilityRole="link" hitSlop={8} onPress={goBack}>
          <Typography weight="semibold" tone="accent">
            Ingresar con correo
          </Typography>
        </Pressable>
      </View>
    </Screen>
  );
}
