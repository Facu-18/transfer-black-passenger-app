import { transferBlackApi } from '@/core/api/transfer-black-api';
import type { ApiDataResponse } from '@/infrastructure/interfaces/api-responses';
import type { AuthSession, AuthUser } from '@/infrastructure/interfaces/auth';
import type {
  AuthSessionResponse,
  RegisterPassengerRequest,
} from '@/infrastructure/interfaces/auth-api';
import { AuthMapper } from '@/infrastructure/mappers/auth.mapper';

export interface RegisterPassengerInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string | null;
  /** E.164, por ejemplo `+5493511234567`. */
  phone: string;
  /** Codigo del SMS cuando el celular ya se valido al intentar ingresar con el. */
  phoneCode?: string | undefined;
}

export interface RegisterPassengerResult {
  user: AuthUser;
  session: AuthSession;
}

/**
 * Crea la cuenta del pasajero con nombre y celular en una sola solicitud
 * (`POST /auth/register`): si el celular ya es de otra cuenta no se crea nada.
 * Con `phoneCode` el backend valida el SMS y la cuenta nace con el celular
 * verificado.
 *
 * Errores (`ApiRequestError.code`): 409 `EMAIL_ALREADY_EXISTS`, 409
 * `PHONE_ALREADY_REGISTERED`, 409 `PHONE_BELONGS_TO_NON_PASSENGER` y, con
 * codigo, `VERIFICATION_CODE_INVALID` / `VERIFICATION_CODE_EXPIRED` / `VERIFICATION_CODE_LOCKED`.
 */
export async function registerPassengerAction(input: RegisterPassengerInput): Promise<RegisterPassengerResult> {
  const body: RegisterPassengerRequest = {
    email: input.email.trim().toLowerCase(),
    password: input.password,
    first_name: input.firstName,
    ...(input.lastName ? { last_name: input.lastName } : {}),
    phone: input.phone,
    ...(input.phoneCode ? { phone_code: input.phoneCode } : {}),
  };

  const { data } = await transferBlackApi.post<ApiDataResponse<AuthSessionResponse>>('/auth/register', body);

  const user = AuthMapper.toUser(data.data.profile);
  return {
    session: AuthMapper.toSession(data.data.tokens),
    // Por si la respuesta no trae los datos del perfil: son los que se mandaron.
    user: {
      ...user,
      firstName: user.firstName ?? input.firstName,
      lastName: user.lastName ?? input.lastName,
      phone: user.phone ?? input.phone,
    },
  };
}
