import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import type { OtpInputRef } from 'react-native-otp-entry';

import { resendVerificationAction } from '@/core/actions/resend-verification.action';
import { setAccountEmailAction } from '@/core/actions/set-account-email.action';
import { verifyEmailAction } from '@/core/actions/verify-email.action';
import { ApiRequestError } from '@/core/api/api-request-error';
import { useCountdown } from '@/presentation/hooks/useCountdown';
import { DEFAULT_RATE_LIMIT_SECONDS, useRateLimitCooldown } from '@/presentation/hooks/useRateLimitCooldown';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { getApiErrorMessage } from '@/presentation/utils/api-error-message';
import { emailField } from '@/presentation/utils/auth-form-fields';
import { handleExpiredSession as showExpiredSession } from '@/presentation/utils/expired-session';
import { describeVerificationCodeError, readVerificationCodeDetail } from '@/presentation/utils/verification-code-error';

export const VERIFICATION_CODE_LENGTH = 6;

/** Igual al cooldown del backend (`EMAIL_VERIFICATION_RESEND_COOLDOWN_SECONDS`). */
export const EMAIL_RESEND_COOLDOWN_SECONDS = 45;

type Feedback = { tone: 'danger' | 'accent'; message: string } | null;

export function useVerifyEmail() {
  const email = useAuthStore((state) => state.user?.email ?? null);
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const markEmailVerified = useAuthStore((state) => state.markEmailVerified);

  const otpRef = useRef<OtpInputRef>(null);
  const [code, setCode] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const countdown = useCountdown(EMAIL_RESEND_COOLDOWN_SECONDS);
  const rateLimit = useRateLimitCooldown();
  // Cambiar el correo (lo escribio mal y el codigo nunca le va a llegar).
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newEmailError, setNewEmailError] = useState<string | undefined>(undefined);
  const [isSavingEmail, setIsSavingEmail] = useState(false);

  const goHome = () => {
    markEmailVerified();
    // Ruta sin grupos: `/home` resuelve igual aunque viva dentro de `(app)/(tabs)`.
    router.replace('/home');
  };

  // Si el usuario tardo en abrir el correo, vuelve a iniciar sesion (y el login lo trae de nuevo aca).
  const handleExpiredSession = () => showExpiredSession('Inicia sesión de nuevo para validar tu código.');

  const onCodeChange = (text: string) => {
    setCode(text);
    // El error del codigo anterior deja de aplicar en cuanto el usuario escribe otro.
    if (feedback?.tone === 'danger' && text.length > 0) {
      setFeedback(null);
    }
  };

  const verify = async (value: string = code) => {
    if (value.length !== VERIFICATION_CODE_LENGTH || isVerifying) {
      return;
    }

    setIsVerifying(true);
    setFeedback(null);

    try {
      await verifyEmailAction(value);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      goHome();
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) {
        handleExpiredSession();
        return;
      }

      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setFeedback({
        tone: 'danger',
        message: describeVerificationCodeError(error, 'No pudimos validar el código. Intenta de nuevo.'),
      });
      setCode('');
      otpRef.current?.clear();
      otpRef.current?.focus();
    } finally {
      setIsVerifying(false);
    }
  };

  const resend = async () => {
    if (countdown.isRunning || isResending) {
      return;
    }

    setIsResending(true);
    setFeedback(null);

    try {
      await resendVerificationAction();
      countdown.restart();
      setCode('');
      otpRef.current?.clear();
      otpRef.current?.focus();
      setFeedback({
        tone: 'accent',
        message: email ? `Te enviamos un código nuevo a ${email}.` : 'Te enviamos un código nuevo.',
      });
    } catch (error) {
      if (error instanceof ApiRequestError) {
        if (error.status === 401) {
          handleExpiredSession();
          return;
        }
        // Tambien es un 429, pero no es "demasiados intentos": va antes del rate limit.
        if (error.code === 'VERIFICATION_RECENTLY_SENT') {
          countdown.restart(readVerificationCodeDetail(error, 'retry_in_seconds') ?? EMAIL_RESEND_COOLDOWN_SECONDS);
          setFeedback({ tone: 'danger', message: 'Ya te enviamos un código hace instantes. Espera para pedir otro.' });
          return;
        }
        if (rateLimit.start(error)) {
          // El reenvio queda bloqueado por el mismo tiempo que la espera del 429.
          countdown.restart(Math.ceil(error.retryAfterSeconds ?? DEFAULT_RATE_LIMIT_SECONDS));
          return;
        }
        if (error.code === 'EMAIL_ALREADY_VERIFIED') {
          goHome();
          return;
        }
      }

      setFeedback({ tone: 'danger', message: getApiErrorMessage(error, 'No pudimos reenviar el código. Intenta de nuevo.') });
    } finally {
      setIsResending(false);
    }
  };

  const startEditingEmail = () => {
    setNewEmail(email ?? '');
    setNewEmailError(undefined);
    setIsEditingEmail(true);
  };

  const cancelEditingEmail = () => {
    setIsEditingEmail(false);
    setNewEmailError(undefined);
  };

  /** Guarda el correo nuevo y le manda el PIN; el anterior deja de servir. */
  const saveNewEmail = async () => {
    if (isSavingEmail) {
      return;
    }
    const parsed = emailField.safeParse(newEmail);
    if (!parsed.success) {
      setNewEmailError(parsed.error.issues[0]?.message ?? 'Ingresá un correo válido');
      return;
    }

    setIsSavingEmail(true);
    setNewEmailError(undefined);
    setFeedback(null);
    try {
      await setAccountEmailAction(parsed.data);
      if (user) {
        setUser({ ...user, email: parsed.data, emailVerified: false });
      }
      setIsEditingEmail(false);
      countdown.restart(EMAIL_RESEND_COOLDOWN_SECONDS);
      setCode('');
      otpRef.current?.clear();
      setFeedback({ tone: 'accent', message: `Te enviamos un código nuevo a ${parsed.data}.` });
    } catch (error) {
      if (error instanceof ApiRequestError) {
        if (error.status === 401) {
          handleExpiredSession();
          return;
        }
        // VERIFICATION_RECENTLY_SENT tambien es un 429: se resuelve en el switch, sin la espera general.
        if (error.code !== 'VERIFICATION_RECENTLY_SENT' && rateLimit.start(error)) {
          return;
        }
        switch (error.code) {
          case 'EMAIL_ALREADY_EXISTS':
            setNewEmailError('Ese correo ya tiene una cuenta. Iniciá sesión con él o usá otro.');
            return;
          case 'EMAIL_ALREADY_VERIFIED':
            goHome();
            return;
          case 'EMAIL_ALREADY_SET':
            setNewEmailError('No pudimos cambiar el correo. Escribinos por WhatsApp y lo resolvemos.');
            return;
          case 'VERIFICATION_RECENTLY_SENT': {
            const seconds = readVerificationCodeDetail(error, 'retry_in_seconds') ?? EMAIL_RESEND_COOLDOWN_SECONDS;
            countdown.restart(seconds);
            setNewEmailError(`Ya te enviamos un código hace instantes. Esperá ${seconds} s para cambiar el correo.`);
            return;
          }
        }
      }
      setNewEmailError(getApiErrorMessage(error, 'No pudimos cambiar el correo. Intentá de nuevo.'));
    } finally {
      setIsSavingEmail(false);
    }
  };

  return {
    email,
    isEditingEmail,
    newEmail,
    setNewEmail: (text: string) => {
      setNewEmail(text);
      if (newEmailError) setNewEmailError(undefined);
    },
    newEmailError,
    isSavingEmail,
    startEditingEmail,
    cancelEditingEmail,
    saveNewEmail,
    otpRef,
    code,
    onCodeChange,
    verify,
    isVerifying,
    resend,
    isResending,
    resendSecondsLeft: countdown.secondsLeft,
    canResend: !countdown.isRunning && !isResending,
    feedback: rateLimit.message ? ({ tone: 'danger', message: rateLimit.message } satisfies Feedback) : feedback,
  };
}
