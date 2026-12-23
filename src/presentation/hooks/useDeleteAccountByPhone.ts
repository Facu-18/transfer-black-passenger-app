import { deleteAccountAction } from '@/core/actions/delete-account.action';
import { sendPhoneCodeAction } from '@/core/actions/send-phone-code.action';
import { deleteAccountErrorMessage, finishAccountDeletion } from '@/presentation/hooks/useDeleteAccount';
import { useSmsCode } from '@/presentation/hooks/useSmsCode';
import { handleExpiredSession } from '@/presentation/utils/expired-session';

/** Elimina una cuenta sin contraseña: la confirma un codigo por SMS a su celular verificado. */
export function useDeleteAccountByPhone() {
  return useSmsCode({
    sendCode: sendPhoneCodeAction,
    verifyCode: async (_phoneE164, code) => {
      await deleteAccountAction({ code });
      await finishAccountDeletion();
    },
    describeError: (error) =>
      error.code === 'OTP_DELIVERY_FAILED'
        ? 'No pudimos enviar el SMS. Probá de nuevo en unos minutos.'
        : deleteAccountErrorMessage(error),
    onUnauthorized: () => handleExpiredSession(),
  });
}
