import { sendAccountPhoneCodeAction } from '@/core/actions/send-account-phone-code.action';
import { verifyAccountPhoneAction } from '@/core/actions/verify-account-phone.action';
import type { ApiRequestError } from '@/core/api/api-request-error';
import type { AuthUser } from '@/infrastructure/interfaces/auth';
import { useSmsCode } from '@/presentation/hooks/useSmsCode';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { handleExpiredSession } from '@/presentation/utils/expired-session';

function describeAccountPhoneError(error: ApiRequestError): string | null {
  switch (error.code) {
    case 'PHONE_INVALID':
      return 'Ese número no es un celular argentino válido.';
    case 'OTP_DELIVERY_FAILED':
      return 'No pudimos enviar el SMS. Probá de nuevo en unos minutos.';
    // Una persona, una cuenta: no se fusionan.
    case 'PHONE_ALREADY_REGISTERED':
      return 'Ese celular ya tiene una cuenta: ingresá con tu celular.';
    case 'PHONE_ALREADY_VERIFIED':
      return 'Ese celular ya está verificado en tu cuenta.';
    default:
      return null;
  }
}

/**
 * Verificar por SMS el celular de la cuenta. Con el celular verificado, el
 * ingreso por celular y el QR de la web expres entran a esta misma cuenta en
 * vez de crear otra.
 */
export function useAccountPhone({ onVerified }: { onVerified?: (user: AuthUser) => void } = {}) {
  const setUser = useAuthStore((state) => state.setUser);

  return useSmsCode({
    sendCode: sendAccountPhoneCodeAction,
    verifyCode: async (phoneE164, code) => {
      const user = await verifyAccountPhoneAction(phoneE164, code);
      setUser(user);
      onVerified?.(user);
    },
    describeError: describeAccountPhoneError,
    onUnauthorized: () => handleExpiredSession(),
  });
}
