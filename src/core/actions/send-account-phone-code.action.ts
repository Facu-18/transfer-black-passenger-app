import { transferBlackApi } from '@/core/api/transfer-black-api';
import type { ApiDataResponse } from '@/infrastructure/interfaces/api-responses';
import type { PhoneSendRequest, PhoneSendResponse } from '@/infrastructure/interfaces/auth-api';

/**
 * Pide el codigo por SMS para verificar el celular de la cuenta
 * (`POST /users/me/phone/send`). Devuelve los segundos de vida del codigo.
 *
 * Errores que interesan a la pantalla (`ApiRequestError.code`): los de
 * `sendPhoneCodeAction`, mas 409 `PHONE_ALREADY_REGISTERED` (el celular es de
 * otra cuenta) y 409 `PHONE_ALREADY_VERIFIED`.
 */
export async function sendAccountPhoneCodeAction(phoneE164: string): Promise<number> {
  const body: PhoneSendRequest = { phone: phoneE164 };
  const { data } = await transferBlackApi.post<ApiDataResponse<PhoneSendResponse>>('/users/me/phone/send', body);
  return data.data.expires_in;
}
