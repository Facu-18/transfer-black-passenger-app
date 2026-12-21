import { View } from 'react-native';

import { GlassSurface } from '@/presentation/components/GlassSurface';
import { SmsCodeVerification } from '@/presentation/components/SmsCodeVerification';
import { Typography } from '@/presentation/components/Typography';
import { usePhoneLogin } from '@/presentation/hooks/usePhoneLogin';

/**
 * Ingreso con el celular dentro del login (pestana "Celular"): codigo por SMS,
 * sin contrasena. Mismo flujo que la pantalla `/phone-login`.
 */
export function PhoneLoginPanel() {
  const flow = usePhoneLogin();

  return (
    <GlassSurface className="w-full gap-4 rounded-3xl px-4 py-5">
      {flow.phoneE164 === null ? (
        <View className="gap-1">
          <Typography variant="caption" tone="secondary">
            Te vamos a enviar un código por SMS. Si ya pediste viajes con este celular (también desde el QR), entrás a
            esa cuenta.
          </Typography>
        </View>
      ) : null}
      <SmsCodeVerification flow={flow} sendLabel="Enviar código" verifyLabel="Ingresar" />
    </GlassSurface>
  );
}
