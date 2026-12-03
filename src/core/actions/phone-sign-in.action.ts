import { transferBlackApi } from '@/core/api/transfer-black-api';
import type { LoginResult } from '@/core/actions/login.action';
import type { ApiDataResponse } from '@/infrastructure/interfaces/api-responses';
import type { AuthSessionResponse, PhoneSignInRequest } from '@/infrastructure/interfaces/auth-api';
import { AuthMapper } from '@/infrastructure/mappers/auth.mapper';

/**
 * Ingresa con el celular y el codigo del SMS (`POST /auth/phone/verify`), sin
 * contrasena: entra a la cuenta que tiene ese celular verificado (la de la web
 * expres o la de la app). Desde el login no se crean cuentas.
 *
 * Errores que interesan a la pantalla (`ApiRequestError.code`):
 * - 400 `TERMS_NOT_ACCEPTED`: no hay cuenta con ese celular (el codigo sigue vigente).
 * - 400 `VERIFICATION_CODE_INVALID`, 410 `VERIFICATION_CODE_EXPIRED`, 429 `VERIFICATION_CODE_LOCKED`.
 * - 409 `PHONE_BELONGS_TO_NON_PASSENGER`, 403 `ACCOUNT_NOT_ACTIVE`.
 */
export async function phoneSignInAction(phoneE164: string, code: string): Promise<LoginResult> {
  const body: PhoneSignInRequest = { phone: phoneE164, code, accepted_terms: false };
  const { data } = await transferBlackApi.post<ApiDataResponse<AuthSessionResponse>>('/auth/phone/verify', body);

  return {
    user: AuthMapper.toUser(data.data.profile),
    session: AuthMapper.toSession(data.data.tokens),
  };
}
