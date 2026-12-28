@AGENTS.md

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repositorio

App móvil del **pasajero** de Transfer Black (remis/transfer, Córdoba, Argentina). Expo SDK 58,
React Native 0.88, TypeScript 6, NativeWind 4 + Tailwind 3.4, Expo Router.

Este repo tiene **solo la app**. El backend vive en `Facu-18/Transfer-Black` (carpeta `backend/`),
que además contiene `ESPECIFICACION_PROYECTO.md`, la fuente de los requisitos. La app consume el
backend **desplegado** (`EXPO_PUBLIC_API_URL`), cuyo contrato real se lee en
https://transfer-black-api-ih1o.onrender.com/docs — esa documentación manda por encima de cualquier
ticket: los nombres de eventos y de campos del ticket no siempre coinciden con lo implementado.

El `README.md` documenta a fondo el entorno, los comandos, la arquitectura, los Design Tokens y
cada pantalla ya construida. Lo de acá es lo que no se deduce leyendo un archivo suelto.

Código, comentarios y textos de UI en español. En el código, sin tildes; en lo que ve el usuario,
con tildes y en voseo rioplatense.

## Comandos

```bash
npm install
npx expo start            # Metro; `a` abre en Android, o QR con Expo Go (SDK 58)
npm run typecheck         # tsc --noEmit: no hay linter, esta es la verificación estática
npx expo-doctor           # desajustes de dependencias del SDK
npx expo export --platform android --output-dir <tmp>   # arma el bundle: detecta errores que el typecheck no ve
```

No hay tests automatizados. Antes de dar algo por terminado: `typecheck` + `expo export`, y probarlo
en un dispositivo. Las dependencias nativas se agregan **siempre** con `npx expo install`.

## Reglas que no se ven en un archivo

- **Colores:** solo en `src/presentation/theme/colors.js`, que importa `tailwind.config.js`. La
  paleta de Tailwind está **reemplazada**: fuera de esos tokens no existen clases de color, y nunca
  se escribe un hexadecimal en un componente. Debe ser idéntica en la futura app de conductores.
- **Textos:** siempre con el componente `Typography`. El peso y el color van por props, no por
  `className`: dos clases que pisan la misma propiedad se resuelven por el orden de la hoja
  generada, no por el orden en que se escriben.
- **Fuentes:** las clases `font-*` eligen el **archivo** de Montserrat; la utilidad `fontWeight` de
  Tailwind está desactivada a propósito (en Android engrosa la fuente sintéticamente).
- **Capas:** `core/` (actions + cliente HTTP y socket, sin React Native) → `infrastructure/`
  (interfaces de la API, mappers, storage) → `presentation/` (componentes, hooks, pantallas, store).
  Las respuestas snake_case del backend no llegan a los componentes: se mapean antes. Los archivos
  de `src/app/` solo exportan una pantalla. El recorrido es siempre pantalla → hook
  (`presentation/hooks`) → action (`core/actions`) → `core/api` + mapper; una pantalla nunca llama a
  la API. Imports con alias `@/` → `src/`; TypeScript `strict`, sin `any` salvo justificado al lado.
- **Errores:** el interceptor convierte todo fallo en `ApiRequestError` (`status`, `code`, `message`,
  `details`; `NETWORK_ERROR` / `TIMEOUT` si no hubo respuesta). El mensaje al usuario se decide por
  `status` y `code`, nunca por el texto del backend.
- **Entorno:** `.env` (copia de `.env.example`). Las `EXPO_PUBLIC_*` quedan escritas en el bundle
  (nada secreto) y se leen con acceso literal a `process.env`; tras cambiarlas hay que reiniciar
  Metro. En un celular físico `localhost` es el celular: usar la IP de la PC.
- **Proveedores de mapas:** Google, siempre detrás del backend (`PlacesProvider`,
  `core/api/places-provider.ts` → `google-places-provider.ts`); se cambia en un solo archivo. La app
  no tiene key de Places/Geocoding ni le habla a Google directo: pide `GET /places/autocomplete`,
  `GET /places/details/:placeId` y `GET /places/reverse` al propio backend, que usa su key de
  servidor. El autocompletado no trae coordenadas (`PlaceSuggestion`): hace falta `getPlaceDetails`
  (con el mismo `session_token` de UUID que agrupó el autocompletado) para resolverlas y recién ahí
  armar un `Place`. Ojo: el `placeId` viaja a `POST /rides/quote`, así que el backend tiene que usar
  el mismo proveedor. La ruta del mapa de la cotización viene en `route.polyline` (ya no se pide
  aparte); no hay proveedor de rutas para el chofer en movimiento (el backend no expone eso), así que
  `useDriverEta` siempre estima en línea recta. En Android, el Maps SDK usa la key de
  `EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY` vía `app.config.ts` (restringida por paquete + SHA-1); iOS
  usa Google con `EXPO_PUBLIC_GOOGLE_MAPS_IOS_KEY` (restringida por bundle id), solo en un build propio:
  Expo Go para iOS no trae el SDK y cae en Apple Maps (`presentation/utils/map-provider.ts`).

## Cosas del backend que sorprenden

- **Socket.IO:** el token va en el handshake y hay que emitir `ride:join` para entrar a la sala del
  viaje. Los eventos son `trip:status_changed` (solo trae `status`) y `driver:location` (cada 3 s).
  **REST es la verdad**: cada aviso dispara una consulta a `GET /rides/{tripId}`, que trae estado,
  origen, destino, chofer, auto, tarifa, estado del pago y si ya se calificó.
- **Un aviso emitido antes de entrar a la sala se pierde.** Por eso la app re-consulta al confirmarse
  `ride:joined`, al reconectar y al volver del segundo plano, y consulta cada 15 s mientras el viaje
  está en `draft` o `searching`. Sin eso, un pago con tarjeta deja la pantalla trabada.
- **Mercado Pago:** siempre se abre `init_point`, con `WebBrowser.openAuthSessionAsync` (la app ya
  escucha el deep link de vuelta, `transferblack-passenger://payment-return`). El viaje queda en
  `draft` hasta que el pago se acredita por webhook, cosa que puede tardar unos segundos. El backend
  **no** configura `back_urls` todavia: hasta que lo haga, el checkout no redirige solo y el
  pasajero tiene que cerrarlo a mano.
- **Despacho:** la app no lo pide. El servidor ofrece los viajes en `searching` cada 10 s y reintenta.
- **Tokens:** el access token dura 15 minutos y el refresh **rota** en cada uso. El interceptor
  renueva una sola vez a la vez (`core/api/session-refresh.ts`): mandar dos veces el mismo refresh
  token cierra la sesión. El access token vive solo en memoria (`useAuthStore`) y el refresh en
  `expo-secure-store`; al abrir la app, `useSessionRestore` lo usa para renovar la sesión y cargar
  el perfil antes de decidir rutas públicas o privadas (ver README, "API y sesión").
- **Idempotencia:** las operaciones que mueven plata mandan `Idempotency-Key`
  (`core/api/idempotency.ts`), una por intento de confirmación y no por solicitud: si se regenera en
  cada reintento, se puede cobrar dos veces.
- **Render se duerme:** la primera solicitud tras un rato sin tráfico puede tardar ~1 minuto; por eso
  el timeout de Axios es de 60 s. No es un bug de la app.
- **Cancelar** pide `reason_code` (no `reason`). El reembolso por Mercado Pago es **automático** solo si
  el pasajero cancela dentro de los primeros `CANCELLATION_AUTO_REFUND_WINDOW_SECONDS` (5 min) desde que
  se acreditó el pago; pasada esa ventana queda **por reclamo** (lo resuelve un admin a mano, sin llamar a
  Mercado Pago). Si cancela el chofer, un admin o el sistema (por ejemplo `no_driver_found`, sin chofer
  tras `TRIP_SEARCH_TIMEOUT_MINUTES`) siempre es automático: nunca es culpa del pasajero. Un reservado
  prepago siempre es por reclamo, sin importar quién cancele ni la ventana. `GET /rides/{tripId}/
  cancellation-preview` adelanta `refund_mode` (`automatic` / `claim` / `none`) y `auto_refund_window_ends_at`
  antes de cancelar de verdad; la respuesta de `POST /rides/{tripId}/cancel` trae el mismo `refund_mode` en
  `cancellation`, y el detalle del viaje (`GET /rides/{tripId}`) expone el reintegro en curso en `refund`
  (`status` puede ser `claim_required`).
- **Chat del viaje:** las rutas cuelgan de `/trips/:tripId/messages` (no `/rides/...`), montadas bajo el mismo
  `/api/v1` que el resto. Desde el backend `e0a5f77` los errores del chat vienen envueltos en
  `{ error: { code, message } }` como el resto de la API (antes iban en la raíz, `{ code, message }`: el
  interceptor sigue reconociendo esa forma vieja por si algún ambiente no se redesplegó); en
  `VALIDATION_ERROR` `message` es el array de `issues` de Zod (objetos con `message`, `path`, no strings
  sueltos). El `senderRole` real de un mensaje es `'passenger' | 'provider'`: el contrato del backend
  (`chat-contract.md`) documenta `'passenger'` pero nunca muestra el valor del lado del chofer, que es
  `'provider'` y no `'driver'` como sugeriría el resto de la API. El `ChatGateway` de Socket.IO ya se
  instancia en el servidor (mismo namespace y autenticación que el seguimiento del viaje): `chat.join`
  confirma con ack y la app se mantiene por eventos, con polling solo como respaldo si el ack falla o
  tarda, o si el socket está caído. La sala del chat es `ride_<tripId>` (guion bajo), distinta de la sala
  del seguimiento del viaje, `ride:<tripId>` (dos puntos): entrar a una no entra a la otra. Las salas de
  Socket.IO se pierden en cada reconexión, así que hay que volver a mandar `chat.join`. La ventana de
  gracia post-viaje (`CHAT_CLOSED` a las 24 h) la calcula el backend desde `finishedAt`/`cancelledAt`
  (antes era desde `updatedAt`); la app no la replica y confía en la respuesta real de cada `POST`.
- **Saldo prepago corporativo** (`payment.type: 'corporate'` en `POST /rides/{tripId}/confirm`): no abre
  checkout, como efectivo; descuenta el saldo que la empresa ya cargó (prepago, no cuenta corriente). La
  elegibilidad para pagar así no sale de un endpoint aparte: viaja en `GET /corporate/membership/me`
  (`can_ride_on_account`, `reason`, `company_balance.available` y `consumption` por empleado/centro de
  costo/empresa, este último ya opcional). Si la tarifa elegida supera `company_balance.available`, la
  app deshabilita la pastilla para esa tarifa aunque `can_ride_on_account` siga en `true`. Errores al
  confirmar: `CORPORATE_MEMBERSHIP_REQUIRED` (403), `COMPANY_SUSPENDED`, `CORPORATE_INSUFFICIENT_BALANCE`
  (409, con `details.available/required/currency`), `CORPORATE_LIMIT_REQUIRED` (por compatibilidad con un
  backend viejo), `CORPORATE_LIMIT_EXCEEDED` (409, con `details.scope/limit/committed/remaining`),
  `COST_CENTER_NOT_ALLOWED` (403), `COST_CENTER_COMPANY_MISMATCH`, `COST_CENTER_NOT_ACTIVE`. La app no
  ofrece elegir centro de costo (solo lo puede mandar un responsable, y esta versión no lo expone), así
  que nunca manda `cost_center_id`.
- **Recuperar contraseña** son tres endpoints públicos: `POST /auth/forgot-password` `{ email }`
  siempre responde 202 (exista o no la cuenta, para no enumerar usuarios; si está en cooldown de
  reenvío tampoco lo avisa, solo no manda nada nuevo); `POST /auth/reset-password/verify`
  `{ email, code }` → `{ reset_token, expires_in }` (10 min, un solo uso, se rota si se vuelve a
  verificar un PIN válido) — un email inexistente responde igual que un PIN inválido,
  `VERIFICATION_CODE_INVALID`, sin `details.attempts_remaining`; y `POST /auth/reset-password`
  `{ reset_token, new_password }`, que revoca **todas** las refresh sessions del usuario (tiene que
  volver a iniciar sesión en todos sus dispositivos) y falla con `RESET_TOKEN_INVALID` si el token
  es desconocido, ya se usó o venció.
- **Límites de solicitudes (429 `RATE_LIMIT_EXCEEDED`)**: `POST /auth/login` (5/min), `send-otp`,
  `forgot-password` y `resend-verification` (5/min, compartido `authSendOtpRateLimiter`) y
  `POST /rides/quote` (20/min por usuario). Traen `Retry-After` (segundos) y `details.retry_after_seconds`;
  el interceptor los vuelca en `ApiRequestError.retryAfterSeconds` (header primero, `details` de respaldo).
  `verify-email`, `reset-password/verify` y `reset-password` no tienen límite propio. La cuenta
  regresiva vive en `useRateLimitCooldown` (60 s si no se sabe cuánto): deshabilita el botón y muestra
  "Demasiados intentos. Esperá {s}s para reintentar." en vivo; el chat tiene la suya aparte.
- **Servicios por WhatsApp** (Grúa, Colectivo, Flete, Otros) no existen en el backend: viven solo en
  `presentation/utils/whatsapp-services.ts`, no se cotizan ni crean viaje, y abren `wa.me` con origen
  y destino ya escritos. Se muestran aunque la cotización falle.
- **Viaje para un invitado**: el tercero va en `third_party` de `POST /rides/{tripId}/confirm`, no en
  `POST /rides/quote` (que no cambia). El email del invitado es opcional: sin él, no hay aviso por
  correo. No hay proveedor de SMS, así que el titular comparte el `tracking_url` (solo lo trae el
  titular que pidió el viaje, en `GET /rides/{tripId}`) por WhatsApp desde el viaje activo. El
  invitado se guarda en `useTripStore.guestPassenger` y se limpia en `resetTrip()`, como el resto del
  viaje en armado.
- **Historial** (`GET /rides?page&limit&status`): es la vista liviana para una lista (`data.trips` +
  `data.pagination`, con `page/limit/total/total_pages`), no el detalle completo. Sin `status` trae
  todo lo no-borrador, incluidos los viajes en curso (por eso el filtro "Todos" también los muestra);
  el alias `status=active` agrupa todo lo que no sea `completed` ni `cancelled`, pero la app hoy no lo
  usa porque no ofrece ese filtro. `GET /rides/{tripId}` (el mismo detalle que ya usaba el recibo)
  suma `service_type` (categoría) y `fare_breakdown` (`base`/`distance`/`time`/`discount`/`fees`/
  `total`, como texto); `cancelled_at` y `cancellation_reason_code` ya estaban en el contrato pero la
  app no los tipaba. Sin TanStack Query en el listado: es una decisión del ticket, no un olvido.
- **Viajes reservados** (`booking_type: 'scheduled'`): la agencia los crea a mano desde Swagger (no
  hay panel todavía) con fecha y hora fijas (`scheduled_at`) y, opcionalmente, un chofer fijo; el
  pasajero ya los paga por adelantado (`prepaid_at`, por WhatsApp con la agencia, no desde la app) y
  el backend los activa solo unos 20 minutos antes del horario (pasan a `assigned` o `searching`, con
  los avisos de siempre). Mientras siguen en `scheduled`, `GET /rides`, `GET /rides/{tripId}` y el
  nuevo `GET /rides/upcoming` (los reservados del pasajero sin activar, más próximos primero; mismo
  sobre `{ trips: [...] }` que el historial) traen también `reserved_driver` (el chofer que la
  agencia le asignó, sin teléfono; en el detalle con avatar y calificación, en el historial sin
  ninguno de los dos) en vez de `driver`/`vehicle`, que siguen en `null` hasta que se activa. El
  pasajero no puede cancelar uno ya pago desde la app: `POST /rides/{tripId}/cancel` responde 409
  `SCHEDULED_TRIP_CANCEL_VIA_AGENCY` y hay que escribirle a la agencia (ella gestiona el reembolso si
  corresponde); un admin sí puede, por el mismo endpoint.

- **Cuenta suspendida:** un admin la suspende desde el panel. El backend responde `ACCOUNT_SUSPENDED` (403 en
  login con la contraseña correcta y en el ingreso por celular, 401 en `/auth/refresh`); con contraseña incorrecta
  o cuenta eliminada sigue el genérico; también 403 al cotizar y confirmar aunque el token siga vigente, y el socket
  se corta al suspender. El interceptor lo maneja en un solo lugar (`setAccountSuspendedHandler`): marca
  `useAccountSuspendedStore` y el layout público manda a `/account-suspended`. Para todo lo demás, el access
  token vigente dura hasta 15 minutos más.
- **Zonas Rojas en la cotización:** `POST /rides/quote` trae `redZoneAlert` (y su alias `safetyFlags`) **solo** si
  el origen o el destino caen en una zona; a diferencia del resto del contrato, sus campos vienen en camelCase
  (`dispatchBlocked`, `blockReason`, `requiresConfirmation`, `surchargeAmount`, `matchedZones[].policy`). El recargo de
  cada categoría viene aparte, en `pricing.red_zone_surcharge_amount`, y ya está sumado a `total_amount`. El backend
  guarda la evaluación en el borrador y al confirmar responde 422 `RED_ZONE_BLOCKED` si estaba bloqueada; no hay
  campo para "aceptar" una condición especial, así que esa confirmación es solo de la app (`red-zone.mapper.ts`).
- **Peaje:** `total_amount`, `estimated_fare` y `final_fare` **ya lo incluyen: nunca sumarlo**. En la cotización viene
  por categoría (`pricing.tolls_amount` y `tolls_status`), porque cada una va por su propia ruta; `unknown` es un peaje
  sin precio conocido, que el total no incluye, y la app lo advierte. En el detalle, `fare_breakdown.tolls` trae, si el
  viaje se cortó en curso, solo el que se llegó a pasar. Los textos salen de `presentation/utils/toll-copy.ts`.
- **Preferencias de viaje:** viven en la cuenta (`trip_preferences` de `/users/me`) y el backend las copia al viaje
  al confirmar; la app no las manda en el confirm.
- **Cuenta por celular o por correo:** `AuthUser.email` puede ser `null` (cuenta creada desde el QR de la
  web exprés o por "Ingresar con mi celular"). La zona privada pide correo **o** celular verificado
  (`hasVerifiedIdentity`), y desde el backend `feat/verificar-con-sms` pedir un viaje tambien: el
  celular verificado por SMS alcanza (`profile_complete`), y si no, hace falta el correo verificado.
  Al registrarse, la pantalla de verificacion deja elegir el codigo por correo o por SMS
  (`POST /users/me/phone/send` y `/verify`). El login de `/auth/login` ya trae `phone_verified_at`
  (un backend anterior no lo mandaba: `phoneVerified` quedaba en `false` hasta `GET /users/me`). Detalle en el README, "Una cuenta por persona".
- **Registro y celular:** `POST /auth/register` recibe nombre y celular (y `phone_code` si el celular ya se
  validó por SMS); antes de pasar al paso 2 la app consulta `POST /auth/phone/check`, que responde 409
  `PHONE_ALREADY_REGISTERED` si ese celular ya es el verificado de otra cuenta (por ejemplo, la de la web
  exprés). "Ingresar con mi celular" sin cuenta recibe `TERMS_NOT_ACCEPTED` **sin gastar el código** y la app
  sigue al registro con el celular y el código: el código dura `PHONE_OTP_TTL_MINUTES` (5 min). El mail sin
  verificar se puede corregir con `POST /users/me/email` desde la pantalla del PIN.
- **Celulares de otros países:** los campos usan `PhoneInput` (bandera + prefijo, Argentina por defecto con
  "+54 9" y su regla de número local; el resto, número nacional sin el 0). Para que el SMS llegue afuera hay
  que habilitar esos países en Twilio (Geo Permissions).

## Estado y pendientes

Terminado: registro, login, verificación por PIN, recuperación de contraseña (PIN por email), home
con mapa, búsqueda de direcciones, cotización, pago (Mercado Pago y efectivo), radar, chofer en
camino, viaje a bordo, recibo, calificación, viaje para un pasajero invitado, historial de viajes
(listado con filtros y detalle), chat con el chofer asignado, reserva de un viaje por WhatsApp (sin
backend propio: la agencia arregla precio y lo crea a mano) y, del lado de ese mismo viaje reservado
una vez creado por la agencia, su "Próximo viaje" en el home, su filtro y tarjeta en el historial, y
su detalle (con cancelación bloqueada hacia la agencia). Restaurar la sesión al abrir la app, con
retomar un viaje activo si lo hay (`useSessionRestore`).

Pendiente, no por olvido:

- PIN de validación a bordo y llamada: el backend no tiene endpoint ni expone el teléfono.
- Reembolso y penalidad al cancelar: falta definir la política (especificación §24, punto 12).
- `back_urls` del lado del backend (la app ya tiene el deep link de vuelta listo).
- Cuenta (`/account`) es una pantalla provisoria.

## Probar un viaje de punta a punta

Hace falta un chofer conectado por socket mandando posición: Swagger no alcanza, porque el despacho
solo encuentra choferes `online` con ubicación de menos de 5 km. Para eso está el simulador
`simulador-chofer` (fuera de todo repo, con su propio README; la ruta cambia según la máquina):
`npm run manual` lo deja online y las transiciones las hacés desde Swagger; `npm start -- --complete`
recorre el viaje entero solo.

Las credenciales de las cuentas de prueba (pasajero, choferes demo, admin) las publica el propio
Swagger en `/docs`. Un viaje sin cerrar deja al chofer `in_trip` y sin poder tomar otro.
