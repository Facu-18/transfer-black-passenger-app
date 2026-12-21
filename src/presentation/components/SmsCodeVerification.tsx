import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { OtpCodeInput } from '@/presentation/components/OtpCodeInput';
import { Typography } from '@/presentation/components/Typography';
import { VIPButton } from '@/presentation/components/VIPButton';
import { PhoneInput } from '@/presentation/components/PhoneInput';
import { OtpDeliveryNotice } from '@/presentation/components/OtpDeliveryNotice';
import { SMS_CODE_LENGTH, SMS_RESEND_COOLDOWN_SECONDS, type useSmsCode } from '@/presentation/hooks/useSmsCode';
import { formatPhone, invalidPhoneMessage, phoneValueFromE164, toMobileE164 } from '@/presentation/utils/phone';

interface SmsCodeVerificationProps {
  flow: ReturnType<typeof useSmsCode>;
  /** Numero con el que arranca el campo (E.164), por ejemplo el que ya tiene el perfil. */
  initialPhone?: string | null;
  sendLabel?: string;
  verifyLabel: string;
  /**
   * Sin paso del numero: el llamador ya lo tiene (por ejemplo, el campo del
   * formulario) y llama a `flow.send`. Antes de enviar solo se ve el aviso.
   */
  withPhoneStep?: boolean;
}

function formatSeconds(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

/**
 * Pedir el codigo por SMS para un celular y validarlo. La logica vive en
 * `useSmsCode`; esto es solo la vista, compartida por el ingreso con el celular
 * y la verificacion del celular de la cuenta.
 */
export function SmsCodeVerification({
  flow,
  initialPhone = null,
  sendLabel = 'Enviarme el código',
  verifyLabel,
  withPhoneStep = true,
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
      <View className="gap-4">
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
        {feedback}
        <VIPButton title={sendLabel} loading={flow.isSending} onPress={requestCode} />
      </View>
    );
  }

  return (
    <View className="gap-4">
      <View className="items-center gap-1">
        <Typography tone="secondary" className="text-center">
          Ingresá el código de 6 dígitos que enviamos al{' '}
          <Typography weight="semibold" tone="accent">
            {formatPhone(flow.phoneE164)}
          </Typography>
          .
        </Typography>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={flow.reset}>
          <Typography variant="caption" weight="semibold" tone="accent" className="underline">
            Cambiar número
          </Typography>
        </Pressable>
      </View>

      {/* Mientras no escribio nada: el codigo esta viajando. */}
      {flow.code.length === 0 && flow.feedback?.tone !== 'danger' ? (
        <OtpDeliveryNotice
          channel="sms"
          secondsLeft={flow.resendSecondsLeft}
          totalSeconds={SMS_RESEND_COOLDOWN_SECONDS}
        />
      ) : null}

      <OtpCodeInput
        ref={flow.otpRef}
        length={SMS_CODE_LENGTH}
        onTextChange={flow.onCodeChange}
        onFilled={(value) => void flow.verify(value)}
        hasError={flow.feedback?.tone === 'danger'}
      />

      {feedback}

      <VIPButton
        title={verifyLabel}
        loading={flow.isVerifying}
        disabled={flow.code.length !== SMS_CODE_LENGTH}
        onPress={() => void flow.verify()}
      />

      <View className="flex-row flex-wrap items-center justify-center gap-1">
        <Typography tone="secondary">¿No te llegó?</Typography>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !flow.canResend, busy: flow.isSending }}
          disabled={!flow.canResend}
          hitSlop={8}
          onPress={() => void flow.resend()}
        >
          <Typography weight="semibold" tone={flow.canResend ? 'accent' : 'secondary'}>
            {flow.isSending
              ? 'Enviando…'
              : flow.resendSecondsLeft > 0
                ? `Reenviar en ${formatSeconds(flow.resendSecondsLeft)}`
                : 'Reenviar código'}
          </Typography>
        </Pressable>
      </View>
    </View>
  );
}
