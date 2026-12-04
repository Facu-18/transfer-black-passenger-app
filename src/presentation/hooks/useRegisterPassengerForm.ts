import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { registerPassengerAction } from '@/core/actions/register-passenger.action';
import { ApiRequestError } from '@/core/api/api-request-error';
import { useAuthStore } from '@/presentation/store/useAuthStore';
import { getApiErrorMessage } from '@/presentation/utils/api-error-message';
import { emailField, passwordField } from '@/presentation/utils/auth-form-fields';
import { argentineMobileField } from '@/presentation/utils/phone';

// La contraseña replica las reglas del backend (register-passenger.dto):
// asi un dato invalido se corrige en pantalla sin gastar una solicitud.
const registerPassengerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .regex(/^\S+\s+\S+/, 'Ingresa tu nombre y apellido')
    .max(201, 'El nombre es demasiado largo'),
  email: emailField,
  phone: argentineMobileField,
  password: passwordField,
  acceptedTerms: z.boolean().refine((accepted) => accepted, 'Debes aceptar los términos para continuar'),
});

export type RegisterPassengerFormValues = z.input<typeof registerPassengerSchema>;

const DEFAULT_VALUES: RegisterPassengerFormValues = {
  fullName: '',
  email: '',
  phone: '',
  password: '',
  acceptedTerms: false,
};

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

export function useRegisterPassengerForm() {
  const setSession = useAuthStore((state) => state.setSession);
  const [step, setStep] = useState<1 | 2>(1);

  const form = useForm({
    resolver: zodResolver(registerPassengerSchema),
    defaultValues: DEFAULT_VALUES,
    mode: 'onTouched',
  });

  const submit = form.handleSubmit(async ({ fullName, email, phone, password }) => {
    try {
      const { user, session } = await registerPassengerAction({
        ...splitFullName(fullName),
        email,
        phone,
        password,
      });

      await setSession(session, user);
      // El PIN del correo es el paso 3 del alta: la pantalla muestra la misma barra.
      router.replace({ pathname: '/verify-email', params: { step: '3' } });
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 409) {
        form.setError('email', { message: 'Este correo ya tiene una cuenta. Inicia sesión.' }, { shouldFocus: true });
        return;
      }

      form.setError('root.server', {
        message: getApiErrorMessage(error, 'No pudimos crear tu cuenta. Intenta de nuevo.'),
      });
    }
  });

  /** Paso 1 -> 2: valida solo los campos del paso, sin mostrar errores del siguiente. */
  const next = async () => {
    if (await form.trigger([...STEP_FIELDS[1]], { shouldFocus: true })) {
      setStep(2);
    }
  };

  const back = () => {
    form.clearErrors();
    setStep(1);
  };

  return { form, submit, step, next, back };
}
