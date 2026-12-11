import { router } from 'expo-router';

import { phoneSignInAction } from '@/core/actions/phone-sign-in.action';
import { sendPhoneCodeAction } from '@/core/actions/send-phone-code.action';
import { ApiRequestError } from '@/core/api/api-request-error';
import { useSmsCode } from '@/presentation/hooks/useSmsCode';
import { isAccountSuspendedError, useAccountSuspendedStore } from '@/presentation/store/useAccountSuspendedStore';
import { useAuthStore } from '@/presentation/store/useAuthStore';

function describePhoneLoginError(error: ApiRequestError): string | null {
  switch (error.code) {
    case 'PHONE_INVALID':
      return 'Ese número no es un celular válido. Revisá el país y el número.';
    case 'OTP_DELIVERY_FAILED':
      return 'No pudimos enviar el SMS. Probá de nuevo en unos minutos.';
    case 'PHONE_BELONGS_TO_NON_PASSENGER':
      return 'Ese celular es de una cuenta de chofer o administración. Ingresá desde la app que corresponde.';
    case 'ACCOUNT_SUSPENDED':
      return 'Tu cuenta está suspendida.';
    case 'ACCOUNT_NOT_ACTIVE':
      return 'La cuenta de este celular no está activa. Escribinos para resolverlo.';
    default:
      return null;
  }
}

/**
 * "Ingresar con mi celular": codigo por SMS y sin contrasena. Entra a la cuenta
 * que tiene ese celular verificado, como la creada desde el QR de la web expres.
 *
 * Sin cuenta para ese celular, el backend responde `TERMS_NOT_ACCEPTED` sin
 * gastar el codigo: se sigue al registro normal con el celular y el codigo, y
 * la cuenta nace con el celular ya validado.
 */
export function usePhoneLogin() {
  const setSession = useAuthStore((state) => state.setSession);

  return useSmsCode({
    // Cuenta suspendida: el backend lo avisa antes de mandar el SMS y, si llega
    // a pasar, tambien al verificar el codigo. En los dos casos no entra.
    sendCode: async (phoneE164) => {
      try {
        return await sendPhoneCodeAction(phoneE164);
      } catch (error) {
        if (isAccountSuspendedError(error)) useAccountSuspendedStore.getState().markSuspended();
        throw error;
      }
    },
    verifyCode: async (phoneE164, code) => {
      let result;
      try {
        result = await phoneSignInAction(phoneE164, code);
      } catch (error) {
        if (error instanceof ApiRequestError && error.code === 'TERMS_NOT_ACCEPTED') {
          router.replace({ pathname: '/register', params: { phone: phoneE164, code } });
          return;
        }
        if (isAccountSuspendedError(error)) useAccountSuspendedStore.getState().markSuspended();
        throw error;
      }
      const { user, session } = result;
      await setSession(session, user);
      // Celular verificado: entra aunque todavia no tenga mail. El mail se pide al pedir un viaje.
      router.replace('/home');
    },
    describeError: describePhoneLoginError,
  });
}
