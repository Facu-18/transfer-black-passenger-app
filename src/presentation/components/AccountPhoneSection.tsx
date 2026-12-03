import { BadgeCheck, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { SmsCodeVerification } from '@/presentation/components/SmsCodeVerification';
import { Typography } from '@/presentation/components/Typography';
import { useAccountPhone } from '@/presentation/hooks/useAccountPhone';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { colors } from '@/presentation/theme/colors';
import { normalizeArgentineMobile } from '@/presentation/utils/phone';

interface AccountPhoneSectionProps {
  /** Lo que hay escrito en el campo de telefono del formulario (numero local). */
  typedPhone: string;
  /** El celular quedo verificado: el formulario muestra el numero nuevo. */
  onVerified: (phoneE164: string) => void;
}

/**
 * Debajo del campo de telefono de "Mi cuenta":
 * - verificado: aviso, y "Cambiar celular" (el nuevo tambien se confirma por SMS);
 * - sin verificar: "Verificar por SMS", opcional, con el numero escrito en el campo.
 */
export function AccountPhoneSection({ typedPhone, onVerified }: AccountPhoneSectionProps) {
  const user = useAuthStore((state) => state.user);
  const [isChanging, setIsChanging] = useState(false);
  const flow = useAccountPhone({
    onVerified: (updated) => {
      setIsChanging(false);
      flow.reset();
      if (updated.phone) onVerified(updated.phone);
    },
  });
  const [typedError, setTypedError] = useState<string | null>(null);

  if (user?.phoneVerified && !isChanging) {
    return (
      <View className="flex-row items-center gap-2">
        <BadgeCheck size={16} color={colors.gold} />
        <Typography variant="caption" tone="secondary" className="flex-1">
          Verificado: podés ingresar con tu celular.
        </Typography>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setIsChanging(true)}>
          <Typography variant="caption" weight="semibold" tone="accent" className="underline">
            Cambiar celular
          </Typography>
        </Pressable>
      </View>
    );
  }

  if (isChanging) {
    return (
      <View className="gap-3">
        <SmsCodeVerification flow={flow} sendLabel="Enviarme el código" verifyLabel="Verificar celular nuevo" />
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => {
            flow.reset();
            setIsChanging(false);
          }}
          className="items-center"
        >
          <Typography variant="caption" weight="semibold" tone="secondary">
            Cancelar
          </Typography>
        </Pressable>
      </View>
    );
  }

  const verifyTyped = () => {
    const phoneE164 = normalizeArgentineMobile(typedPhone);
    if (!phoneE164) {
      setTypedError('Escribí un celular válido para verificarlo.');
      return;
    }
    setTypedError(null);
    void flow.send(phoneE164);
  };

  return (
    <View className="gap-3">
      {flow.phoneE164 === null ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: flow.isSending }}
          disabled={flow.isSending}
          onPress={verifyTyped}
          className="flex-row items-center gap-2 self-start"
        >
          <ShieldCheck size={16} color={colors.gold} />
          <Typography variant="caption" weight="semibold" tone="accent">
            {flow.isSending ? 'Enviando…' : 'Verificar por SMS (opcional)'}
          </Typography>
        </Pressable>
      ) : null}
      {typedError ? (
        <Typography variant="caption" tone="danger">
          {typedError}
        </Typography>
      ) : null}
      <SmsCodeVerification flow={flow} verifyLabel="Verificar celular" withPhoneStep={false} />
    </View>
  );
}
