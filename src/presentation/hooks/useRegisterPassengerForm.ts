import { zodResolver } from '@hookform/resolvers/zod';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { checkPhoneAvailableAction } from '@/core/actions/check-phone-available.action';
import { registerPassengerAction } from '@/core/actions/register-passenger.action';
import { ApiRequestError } from '@/core/api/api-request-error';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { getApiErrorMessage } from '@/presentation/utils/api-error-message';
import { emailField, passwordField } from '@/presentation/utils/auth-form-fields';
import { EMPTY_PHONE, mobilePhoneField, phoneValueFromE164, toMobileE164 } from '@/presentation/utils/phone';

// La contraseña replica las reglas del backend (register-passenger.dto):
// asi un dato invalido se corrige en pantalla sin gastar una solicitud.
const registerPassengerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .regex(/^\S+\s+\S+/, 'Ingresa tu nombre y apellido')
    .max(201, 'El nombre es demasiado largo'),
  email: emailField,
  phone: mobilePhoneField,
  password: passwordField,
  acceptedTerms: z.boolean().refine((accepted) => accepted, 'Debes aceptar los términos para continuar'),
});

export type RegisterPassengerFormValues = z.input<typeof registerPassengerSchema>;

/** "Alejandro Morales Pérez" -> nombre "Alejandro", apellido "Morales Pérez". */
function splitFullName(fullName: string): { firstName: string; lastName: string | null } {
  const [firstName = '', ...rest] = fullName.split(/\s+/);
  return { firstName, lastName: rest.length > 0 ? rest.join(' ') : null };
}

/** Campos de cada paso del formulario; el tercero (verificar el correo) es otra pantalla. */
const STEP_FIELDS = {
  1: ['fullName', 'phone'],
  2: ['email', 'password', 'acceptedTerms'],
} as const;

export const PHONE_TAKEN_MESSAGE = 'Ya tenés una cuenta con este celular: ingresá con tu celular.';

/** Error del celular que se resuelve en el paso 1 (y no con un mensaje general). */
function describePhoneError(error: unknown): string | null {
  if (!(error instanceof ApiRequestError)) {
    return null;
  }
  switch (error.code) {
    case 'PHONE_ALREADY_REGISTERED':
      return PHONE_TAKEN_MESSAGE;
    case 'PHONE_BELONGS_TO_NON_PASSENGER':
      return 'Ese celular es de una cuenta de chofer o administración. Usá otro número.';
    case 'PHONE_INVALID':
      return 'Ese número no es un celular válido. Revisá el país y el número.';
    default:
      return null;
  }
}

/** El codigo del SMS ya no sirve: hay que volver a ingresar con el celular para pedir otro. */
const SMS_CODE_ERRORS = new Set(['VERIFICATION_CODE_INVALID', 'VERIFICATION_CODE_EXPIRED', 'VERIFICATION_CODE_LOCKED']);

/**
 * Alta en pasos. Desde "Ingresar con mi celular" sin cuenta llegan `phone`
 * (E.164) y `code` (el del SMS, todavia sin usar): el celular ya esta validado,
 * no se vuelve a pedir y la cuenta nace con el verificado.
 */
export function useRegisterPassengerForm() {
  const setSession = useAuthStore((state) => state.setSession);
  const params = useLocalSearchParams<{ phone?: string; code?: string }>();
  const verifiedPhone = params.phone && params.code ? params.phone : null;
  const phoneCode = verifiedPhone ? params.code : undefined;

  const [step, setStep] = useState<1 | 2>(1);
  const [isCheckingPhone, setIsCheckingPhone] = useState(false);
  /** El celular ya es de otra cuenta: la pantalla ofrece ingresar con el. */
  const [phoneTaken, setPhoneTaken] = useState(false);
  /** El codigo del SMS vencio o se agotaron los intentos: hay que pedir otro. */
  const [smsCodeExpired, setSmsCodeExpired] = useState(false);

  const form = useForm({
    resolver: zodResolver(registerPassengerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: verifiedPhone ? phoneValueFromE164(verifiedPhone) : EMPTY_PHONE,
      password: '',
      acceptedTerms: false,
    },
    mode: 'onTouched',
  });

  const showPhoneError = (message: string, taken: boolean) => {
    setPhoneTaken(taken);
    setStep(1);
    form.setError('phone', { message }, { shouldFocus: true });
  };

  const submit = form.handleSubmit(async ({ fullName, email, phone, password }) => {
    setSmsCodeExpired(false);
    try {
      const { user, session } = await registerPassengerAction({
        ...splitFullName(fullName),
        email,
        phone,
        password,
        phoneCode,
      });

      await setSession(session, user);
      // El PIN del correo es el paso 3 del alta: la pantalla muestra la misma barra.
      router.replace({ pathname: '/verify-email', params: { step: '3' } });
    } catch (error) {
      if (error instanceof ApiRequestError && error.code === 'EMAIL_ALREADY_EXISTS') {
        form.setError('email', { message: 'Este correo ya tiene una cuenta. Iniciá sesión.' }, { shouldFocus: true });
        return;
      }

      const phoneMessage = describePhoneError(error);
      if (phoneMessage) {
        showPhoneError(phoneMessage, error instanceof ApiRequestError && error.code === 'PHONE_ALREADY_REGISTERED');
        return;
      }

      if (error instanceof ApiRequestError && SMS_CODE_ERRORS.has(error.code)) {
        setSmsCodeExpired(true);
        form.setError('root.server', {
          message: 'El código del SMS venció. Volvé a ingresar con tu celular para pedir uno nuevo; tus datos no se guardaron.',
        });
        return;
      }

      form.setError('root.server', {
        message: getApiErrorMessage(error, 'No pudimos crear tu cuenta. Intenta de nuevo.'),
      });
    }
  });

  /**
   * Paso 1 -> 2: valida solo los campos del paso y, antes de seguir, que el
   * celular no sea de otra cuenta (por ejemplo, la de la web exprés).
   */
  const next = async () => {
    setPhoneTaken(false);
    if (!(await form.trigger([...STEP_FIELDS[1]], { shouldFocus: true }))) {
      return;
    }
    if (verifiedPhone) {
      setStep(2);
      return;
    }

    const phoneE164 = toMobileE164(form.getValues('phone'));
    if (!phoneE164) {
      return;
    }
    setIsCheckingPhone(true);
    try {
      await checkPhoneAvailableAction(phoneE164);
      setStep(2);
    } catch (error) {
      const phoneMessage = describePhoneError(error);
      if (phoneMessage) {
        showPhoneError(phoneMessage, error instanceof ApiRequestError && error.code === 'PHONE_ALREADY_REGISTERED');
      } else {
        form.setError('phone', {
          message: getApiErrorMessage(error, 'No pudimos revisar tu celular. Intentá de nuevo.'),
        });
      }
    } finally {
      setIsCheckingPhone(false);
    }
  };

  const back = () => {
    form.clearErrors();
    setStep(1);
  };

  /** "Ingresar con mi celular" con el numero ya escrito. */
  const goToPhoneLogin = () => {
    const phoneE164 = verifiedPhone ?? toMobileE164(form.getValues('phone'));
    router.replace({ pathname: '/phone-login', params: phoneE164 ? { phone: phoneE164 } : {} });
  };

  return {
    form,
    submit,
    step,
    next,
    back,
    isCheckingPhone,
    phoneTaken,
    smsCodeExpired,
    verifiedPhone,
    goToPhoneLogin,
  };
}
