import { transferBlackApi } from '@/core/api/transfer-black-api';
import type { ApiDataResponse } from '@/infrastructure/interfaces/api-responses';
import type { PhoneCheckRequest, PhoneCheckResponse } from '@/infrastructure/interfaces/auth-api';

/**
 * Antes de crear la cuenta: el celular no puede ser el verificado de otra
 * cuenta (por ejemplo, la de la web expres). No manda SMS.
 *
 * Errores (`ApiRequestError.code`): 409 `PHONE_ALREADY_REGISTERED`, 409
 * `PHONE_BELONGS_TO_NON_PASSENGER`, 400 `PHONE_INVALID`, 429 `RATE_LIMIT_EXCEEDED`.
 */
export async function checkPhoneAvailableAction(phoneE164: string): Promise<string> {
  const body: PhoneCheckRequest = { phone: phoneE164 };
  const { data } = await transferBlackApi.post<ApiDataResponse<PhoneCheckResponse>>('/auth/phone/check', body);
  return data.data.phone_e164;
}
