import { router } from 'expo-router';

import { phoneSignInAction } from '@/core/actions/phone-sign-in.action';
import { sendPhoneCodeAction } from '@/core/actions/send-phone-code.action';
import type { ApiRequestError } from '@/core/api/api-request-error';
import { useSmsCode } from '@/presentation/hooks/useSmsCode';
import { useAuthStore } from '@/presentation/store/useAuthStore';

function describePhoneLoginError(error: ApiRequestError): string | null {
  switch (error.code) {
    case 'PHONE_INVALID':
      return 'Ese número no es un celular argentino válido.';
    case 'OTP_DELIVERY_FAILED':
      return 'No pudimos enviar el SMS. Probá de nuevo en unos minutos.';
    // El login no crea cuentas: sin cuenta para ese celular, el backend pide aceptar terminos.
    case 'TERMS_NOT_ACCEPTED':
      return 'No hay una cuenta con ese celular. Creá tu cuenta para empezar.';
    case 'PHONE_BELONGS_TO_NON_PASSENGER':
      return 'Ese celular es de una cuenta de chofer o administración. Ingresá desde la app que corresponde.';
    case 'ACCOUNT_NOT_ACTIVE':
      return 'La cuenta de este celular no está activa. Escribinos para resolverlo.';
    default:
      return null;
  }
}

/**
 * "Ingresar con mi celular": codigo por SMS y sin contrasena. Entra a la cuenta
 * que tiene ese celular verificado, como la creada desde el QR de la web expres.
 */
export function usePhoneLogin() {
  const setSession = useAuthStore((state) => state.setSession);

  return useSmsCode({
    sendCode: sendPhoneCodeAction,
    verifyCode: async (phoneE164, code) => {
      const { user, session } = await phoneSignInAction(phoneE164, code);
      await setSession(session, user);
      // Celular verificado: entra aunque todavia no tenga mail. El mail se pide al pedir un viaje.
      router.replace('/home');
    },
    describeError: describePhoneLoginError,
  });
}
