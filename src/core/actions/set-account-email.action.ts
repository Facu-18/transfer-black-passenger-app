import { transferBlackApi } from '@/core/api/transfer-black-api';
import type { SetEmailRequest } from '@/infrastructure/interfaces/user-api';

/**
 * Carga el mail de la cuenta y manda el PIN (`POST /users/me/email`); se
 * confirma con `verifyEmailAction`. Mandar el mismo mail sin verificar solo
 * reenvia el PIN.
 *
 * Errores que interesan a la pantalla (`ApiRequestError.code`):
 * - 409 `EMAIL_ALREADY_EXISTS`: el mail es de otra cuenta (no se fusionan).
 * - 409 `EMAIL_ALREADY_SET`: la cuenta ya tiene otro mail verificado (uno sin verificar si se puede corregir).
 * - 409 `EMAIL_ALREADY_VERIFIED`: ese mail ya esta verificado.
 * - 429 `VERIFICATION_RECENTLY_SENT` (`details.retry_in_seconds`) o `RATE_LIMIT_EXCEEDED`.
 */
export async function setAccountEmailAction(email: string): Promise<void> {
  const body: SetEmailRequest = { email: email.trim().toLowerCase() };
  // 202: el correo sale por fuera de la respuesta.
  await transferBlackApi.post('/users/me/email', body);
}
