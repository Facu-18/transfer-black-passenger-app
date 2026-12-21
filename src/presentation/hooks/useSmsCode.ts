import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import type { OtpInputRef } from 'react-native-otp-entry';

import { ApiRequestError } from '@/core/api/api-request-error';
import { useCountdown } from '@/presentation/hooks/useCountdown';
import { DEFAULT_RATE_LIMIT_SECONDS, isRateLimitError, useRateLimitCooldown } from '@/presentation/hooks/useRateLimitCooldown';
import { getApiErrorMessage } from '@/presentation/utils/api-error-message';
import { describeVerificationCodeError } from '@/presentation/utils/verification-code-error';

export const SMS_CODE_LENGTH = 6;

/** Igual a la espera del backend entre dos SMS al mismo numero (`PHONE_OTP_RESEND_COOLDOWN_SECONDS`). */
export const SMS_RESEND_COOLDOWN_SECONDS = 60;

export type SmsCodeFeedback = { tone: 'danger' | 'accent'; message: string } | null;

interface UseSmsCodeOptions {
  /** Pide el SMS. Lanza `ApiRequestError` si no salio. */
  sendCode: (phoneE164: string) => Promise<unknown>;
  /** Valida el codigo; lo que haga despues (abrir la sesion, guardar el perfil) es del llamador. */
  verifyCode: (phoneE164: string, code: string) => Promise<void>;
  /** Mensaje para un error propio del flujo (por `code`); `null` deja el generico. */
  describeError?: (error: ApiRequestError) => string | null;
  /** 401 en un flujo con sesion: el llamador decide (volver a iniciar sesion). */
  onUnauthorized?: () => void;
}

/**
 * Codigo por SMS en dos pasos: pedirlo para un celular y validarlo. Lo comparten
 * el ingreso con el celular y la verificacion del celular de la cuenta.
 */
export function useSmsCode({ sendCode, verifyCode, describeError, onUnauthorized }: UseSmsCodeOptions) {
  const otpRef = useRef<OtpInputRef>(null);
  const [phoneE164, setPhoneE164] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [feedback, setFeedback] = useState<SmsCodeFeedback>(null);
  const countdown = useCountdown(0);
  const rateLimit = useRateLimitCooldown();

  const messageFor = (error: unknown, fallback: string): string => {
    if (error instanceof ApiRequestError) {
      const own = describeError?.(error);
      if (own) return own;
    }
    return describeVerificationCodeError(error, fallback);
  };

  const clearCode = () => {
    setCode('');
    otpRef.current?.clear();
  };

  const send = async (target: string): Promise<void> => {
    if (isSending || rateLimit.isCoolingDown) return;

    setIsSending(true);
    setFeedback(null);
    try {
      await sendCode(target);
      setPhoneE164(target);
      clearCode();
      countdown.restart(SMS_RESEND_COOLDOWN_SECONDS);
      setFeedback({ tone: 'accent', message: 'Te enviamos un código por SMS.' });
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401 && onUnauthorized) {
        onUnauthorized();
        return;
      }
      if (isRateLimitError(error)) {
        rateLimit.start(error);
        // Ya hay un codigo vivo para ese numero: se puede escribir mientras corre la espera.
        if (phoneE164 === target) {
          countdown.restart(Math.ceil(error.retryAfterSeconds ?? DEFAULT_RATE_LIMIT_SECONDS));
        }
        return;
      }
      setFeedback({ tone: 'danger', message: messageFor(error, getApiErrorMessage(error, 'No pudimos enviar el código. Intentá de nuevo.')) });
    } finally {
      setIsSending(false);
    }
  };

  const onCodeChange = (text: string) => {
    setCode(text);
    if (feedback?.tone === 'danger' && text.length > 0) {
      setFeedback(null);
    }
  };

  const verify = async (value: string = code): Promise<void> => {
    if (!phoneE164 || value.length !== SMS_CODE_LENGTH || isVerifying) return;

    setIsVerifying(true);
    setFeedback(null);
    try {
      await verifyCode(phoneE164, value);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401 && onUnauthorized) {
        onUnauthorized();
        return;
      }
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setFeedback({ tone: 'danger', message: messageFor(error, 'No pudimos validar el código. Intentá de nuevo.') });
      clearCode();
      otpRef.current?.focus();
    } finally {
      setIsVerifying(false);
    }
  };

  /** Vuelve a escribir el numero (se equivoco o quiere usar otro). */
  const reset = () => {
    setPhoneE164(null);
    clearCode();
    setFeedback(null);
  };

  return {
    /** Celular al que salio el ultimo codigo; `null` mientras no se pidio ninguno. */
    phoneE164,
    otpRef,
    code,
    onCodeChange,
    send,
    resend: () => (phoneE164 ? send(phoneE164) : Promise.resolve()),
    verify,
    reset,
    isSending,
    isVerifying,
    resendSecondsLeft: countdown.secondsLeft,
    canResend: phoneE164 !== null && !countdown.isRunning && !isSending,
    feedback: rateLimit.message ? ({ tone: 'danger', message: rateLimit.message } satisfies SmsCodeFeedback) : feedback,
  };
}
