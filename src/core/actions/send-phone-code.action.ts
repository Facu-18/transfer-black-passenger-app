import { transferBlackApi } from '@/core/api/transfer-black-api';
import type { ApiDataResponse } from '@/infrastructure/interfaces/api-responses';
import type { PhoneSendRequest, PhoneSendResponse } from '@/infrastructure/interfaces/auth-api';

/**
 * Pide el codigo por SMS para ingresar con el celular (`POST /auth/phone/send`).
 * Devuelve los segundos de vida del codigo.
 *
 * Errores que interesan a la pantalla (`ApiRequestError.code`):
 * - 400 `PHONE_INVALID`: no es un celular argentino.
 * - 429 `RATE_LIMIT_EXCEEDED`: limite o espera entre envios (`retryAfterSeconds`).
 * - 503 `OTP_DELIVERY_FAILED`: el SMS no salio.
 */
export async function sendPhoneCodeAction(phoneE164: string): Promise<number> {
  const body: PhoneSendRequest = { phone: phoneE164 };
  const { data } = await transferBlackApi.post<ApiDataResponse<PhoneSendResponse>>('/auth/phone/send', body);
  return data.data.expires_in;
}
