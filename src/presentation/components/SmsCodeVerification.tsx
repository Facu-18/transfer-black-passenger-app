import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { OtpCodeInput } from '@/presentation/components/OtpCodeInput';
import { OtpDeliveryNotice } from '@/presentation/components/OtpDeliveryNotice';
import { PhoneInput } from '@/presentation/components/PhoneInput';
import { Typography } from '@/presentation/components/Typography';
import { VIPButton } from '@/presentation/components/VIPButton';
import { SMS_CODE_LENGTH, type useSmsCode } from '@/presentation/hooks/useSmsCode';
import { formatPhone, invalidPhoneMessage, phoneValueFromE164, toMobileE164 } from '@/presentation/utils/phone';

interface SmsCodeVerificationProps {
  flow: ReturnType<typeof useSmsCode>;
  /** Numero con el que arranca el campo (E.164), por ejemplo el que ya tiene el perfil. */
  initialPhone?: string | null;
  sendLabel?: string;
  verifyLabel: string;
  /** Linea debajo del campo del celular, antes de pedir el codigo. */
  phoneHint?: string;
  /** Accion extra debajo de "Reenviar codigo" (por ejemplo, "Recibir por correo"). */
  codeFooter?: ReactNode;
  /**
   * Sin paso del numero: el llamador ya lo tiene (por ejemplo, el campo del
   * formulario) y llama a `flow.send`. Antes de enviar solo se ve el aviso.
   */
  withPhoneStep?: boolean;
  /** Falso si el codigo solo vale para ese celular (el de la cuenta): no se ofrece usar otro. */
  canChangePhone?: boolean;
}

function formatSeconds(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

/** Entrada de cada paso: aparece suave en vez de reemplazar al anterior de golpe. */
const STEP_ENTERING = FadeIn.duration(260);

/**
 * Pedir el codigo por SMS para un celular y validarlo (rediseno 02.1 / 02.2 y
 * 03.1 / 03.3). La logica vive en `useSmsCode`; esto es solo la vista,
 * compartida por el ingreso con el celular, la verificacion del registro y la
 * del celular de la cuenta. El titulo de cada paso lo pone la pantalla.
 */
export function SmsCodeVerification({
  flow,
  initialPhone = null,
  sendLabel = 'Enviar código',
  verifyLabel,
  phoneHint,
  codeFooter,
  withPhoneStep = true,
  canChangePhone = true,
}: SmsCodeVerificationProps) {
  const [phone, setPhone] = useState(() => phoneValueFromE164(initialPhone));
  const [phoneError, setPhoneError] = useState<string | undefined>(undefined);

  const requestCode = () => {
    const phoneE164 = toMobileE164(phone);
    if (!phoneE164) {
      setPhoneError(invalidPhoneMessage(phone.country));
      return;
    }
    setPhoneError(undefined);
    void flow.send(phoneE164);
  };

  const feedback = flow.feedback ? (
    <Typography tone={flow.feedback.tone} accessibilityLiveRegion="polite" className="text-center">
      {flow.feedback.message}
    </Typography>
  ) : null;

  if (!flow.phoneE164 && !withPhoneStep) {
    return feedback;
  }

  if (!flow.phoneE164) {
    return (
      <Animated.View key="phone" entering={STEP_ENTERING} className="gap-4">
        <PhoneInput
          returnKeyType="send"
          value={phone}
          onChange={(value) => {
            setPhone(value);
            if (phoneError) setPhoneError(undefined);
          }}
          onSubmitEditing={requestCode}
          error={phoneError}
          editable={!flow.isSending}
        />
        {phoneHint ? (
          <Typography variant="caption" tone="secondary">
            {phoneHint}
          </Typography>
        ) : null}
        {feedback}
        <VIPButton title={sendLabel} loading={flow.isSending} onPress={requestCode} className="mt-4" />
      </Animated.View>
    );
  }

  return (
    <Animated.View key="code" entering={STEP_ENTERING} className="gap-6">
      <View className="gap-1">
        <Typography tone="secondary">Te enviamos un SMS al</Typography>
        <Typography weight="semibold">{formatPhone(flow.phoneE164)}</Typography>
        {canChangePhone ? (
          <Pressable accessibilityRole="button" hitSlop={8} onPress={flow.reset} className="mt-2 self-start">
            <Typography variant="caption" weight="semibold" tone="accent">
              Cambiar celular
            </Typography>
          </Pressable>
        ) : null}
      </View>

      {/* Mientras no escribio nada: el codigo esta viajando. */}
      {flow.code.length === 0 && flow.feedback?.tone !== 'danger' ? (
        <OtpDeliveryNotice channel="sms" />
      ) : null}

      <OtpCodeInput
        ref={flow.otpRef}
        length={SMS_CODE_LENGTH}
        onTextChange={flow.onCodeChange}
        onFilled={(value) => void flow.verify(value)}
        hasError={flow.feedback?.tone === 'danger'}
      />

      {feedback}

      <View className="gap-5">
        <VIPButton
          title={verifyLabel}
          loading={flow.isVerifying}
          disabled={flow.code.length !== SMS_CODE_LENGTH}
          onPress={() => void flow.verify()}
        />

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !flow.canResend, busy: flow.isSending }}
          disabled={!flow.canResend}
          hitSlop={8}
          onPress={() => void flow.resend()}
          className="self-center"
        >
          <Typography variant="caption" weight="semibold" tone={flow.canResend ? 'accent' : 'secondary'}>
            {flow.isSending
              ? 'Enviando…'
              : flow.resendSecondsLeft > 0
                ? `Reenviar código en ${formatSeconds(flow.resendSecondsLeft)}`
                : 'Reenviar código'}
          </Typography>
        </Pressable>

        {codeFooter}
      </View>
    </Animated.View>
  );
}
