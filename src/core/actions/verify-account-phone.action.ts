import { transferBlackApi } from '@/core/api/transfer-black-api';
import type { ApiDataResponse } from '@/infrastructure/interfaces/api-responses';
import type { AuthUser } from '@/infrastructure/interfaces/auth';
import type { CurrentUserResponse, VerifyAccountPhoneRequest } from '@/infrastructure/interfaces/user-api';
import { UserMapper } from '@/infrastructure/mappers/user.mapper';

/**
 * Valida el codigo y deja el celular verificado en la cuenta
 * (`POST /users/me/phone/verify`). Devuelve el perfil actualizado.
 *
 * Errores: los del PIN (`VERIFICATION_CODE_*`) y 409 `PHONE_ALREADY_REGISTERED`.
 */
export async function verifyAccountPhoneAction(phoneE164: string, code: string): Promise<AuthUser> {
  const body: VerifyAccountPhoneRequest = { phone: phoneE164, code };
  const { data } = await transferBlackApi.post<ApiDataResponse<CurrentUserResponse>>('/users/me/phone/verify', body);
  return UserMapper.toAuthUser(data.data);
}
