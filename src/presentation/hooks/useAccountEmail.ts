import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import type { OtpInputRef } from 'react-native-otp-entry';

import { getCurrentUserAction } from '@/core/actions/get-current-user.action';
import { setAccountEmailAction } from '@/core/actions/set-account-email.action';
import { verifyEmailAction } from '@/core/actions/verify-email.action';
import { ApiRequestError } from '@/core/api/api-request-error';
import type { AuthUser } from '@/infrastructure/interfaces/auth';
import { useCountdown } from '@/presentation/hooks/useCountdown';
import { useRateLimitCooldown } from '@/presentation/hooks/useRateLimitCooldown';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { emailField } from '@/presentation/utils/auth-form-fields';
import { handleExpiredSession } from '@/presentation/utils/expired-session';
import { describeVerificationCodeError, readVerificationCodeDetail } from '@/presentation/utils/verification-code-error';

export const EMAIL_CODE_LENGTH = 6;

/** Igual al cooldown del backend (`EMAIL_VERIFICATION_RESEND_COOLDOWN_SECONDS`). */
const RESEND_COOLDOWN_SECONDS = 45;

type Feedback = { tone: 'danger' | 'accent'; message: string } | null;

function describeEmailError(error: unknown, fallback: string): string {
  if (error instanceof ApiRequestError) {
    switch (error.code) {
      case 'EMAIL_ALREADY_EXISTS':
        return 'Ese mail ya tiene una cuenta: ingresá con tu mail y contraseña.';
      case 'EMAIL_ALREADY_SET':
        return 'Tu cuenta ya tiene un correo. Escribinos si necesitás cambiarlo.';
    }
  }
  return describeVerificationCodeError(error, fallback);
}

/**
 * Cargar y verificar el mail de la cuenta. Para pedir un viaje desde la app
 * hace falta el mail verificado: una cuenta que entro con el celular lo carga
 * aca y confirma el PIN que le llega al correo.
 */
export function useAccountEmail({ onVerified }: { onVerified?: (user: AuthUser) => void } = {}) {
  const currentEmail = useAuthStore((state) => state.user?.email ?? null);
  const setUser = useAuthStore((state) => state.setUser);

  const otpRef = useRef<OtpInputRef>(null);
  const [email, setEmail] = useState(currentEmail ?? '');
  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  /** Mail al que salio el PIN; `null` mientras no se pidio. */
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const countdown = useCountdown(0);
  const rateLimit = useRateLimitCooldown();

  const send = async (target: string = email) => {
    const parsed = emailField.safeParse(target);
    if (!parsed.success) {
      setEmailError(parsed.error.issues[0]?.message ?? 'Ingresá un correo válido');
      return;
    }
    if (isSending || rateLimit.isCoolingDown) return;

    setEmailError(undefined);
    setIsSending(true);
    setFeedback(null);
    try {
      await setAccountEmailAction(parsed.data);
      setSentTo(parsed.data);
      setCode('');
      otpRef.current?.clear();
      countdown.restart(RESEND_COOLDOWN_SECONDS);
      setFeedback({ tone: 'accent', message: `Te enviamos un código a ${parsed.data}.` });
    } catch (error) {
      if (error instanceof ApiRequestError) {
        if (error.status === 401) {
          handleExpiredSession();
          return;
        }
        if (rateLimit.start(error)) return;
        // Ya hay un PIN reciente para este mismo mail: se puede escribir mientras corre la espera.
        if (error.code === 'VERIFICATION_RECENTLY_SENT') {
          setSentTo(parsed.data);
          countdown.restart(readVerificationCodeDetail(error, 'retry_in_seconds') ?? RESEND_COOLDOWN_SECONDS);
          setFeedback({ tone: 'accent', message: 'Ya te enviamos un código hace instantes. Revisá tu correo.' });
          return;
        }
      }
      setFeedback({ tone: 'danger', message: describeEmailError(error, 'No pudimos enviar el código. Intentá de nuevo.') });
    } finally {
      setIsSending(false);
    }
  };

  const onCodeChange = (text: string) => {
    setCode(text);
    if (feedback?.tone === 'danger' && text.length > 0) setFeedback(null);
  };

  const verify = async (value: string = code) => {
    if (!sentTo || value.length !== EMAIL_CODE_LENGTH || isVerifying) return;

    setIsVerifying(true);
    setFeedback(null);
    try {
      await verifyEmailAction(value);
      // El perfil completo depende del mail verificado: se relee del backend.
      const user = await getCurrentUserAction();
      setUser(user);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onVerified?.(user);
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        handleExpiredSession();
        return;
      }
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setFeedback({ tone: 'danger', message: describeEmailError(error, 'No pudimos validar el código. Intentá de nuevo.') });
      setCode('');
      otpRef.current?.clear();
      otpRef.current?.focus();
    } finally {
      setIsVerifying(false);
    }
  };

  return {
    email,
    setEmail: (text: string) => {
      setEmail(text);
      if (emailError) setEmailError(undefined);
    },
    emailError,
    sentTo,
    changeEmail: () => {
      setSentTo(null);
      setFeedback(null);
    },
    otpRef,
    code,
    onCodeChange,
    send,
    resend: () => (sentTo ? send(sentTo) : Promise.resolve()),
    verify,
    isSending,
    isVerifying,
    resendSecondsLeft: countdown.secondsLeft,
    canResend: sentTo !== null && !countdown.isRunning && !isSending,
    feedback: rateLimit.message ? ({ tone: 'danger', message: rateLimit.message } satisfies Feedback) : feedback,
  };
}
