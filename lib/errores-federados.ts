/**
 * El BFF vuelve al login con ?error=<code> cuando el ingreso federado falla. Los
 * codes los emite la API (/auth/ypf, /auth/google, /auth/microsoft) o el propio
 * callback; traducirlos acá evita mostrar jerga del protocolo al usuario.
 *
 * Cualquier code que no esté en el mapa cae en el mensaje genérico: es preferible
 * a filtrar detalle interno en la pantalla de login.
 *
 * Lo usan /login y /app-login. Los mensajes no nombran el proveedor porque el
 * code viaja solo, sin decir por cuál vía se intentó.
 */
export const ERRORES_FEDERADOS: Record<string, string> = {
  ACCESS_NOT_PROVISIONED:
    "Tu cuenta no está habilitada en la plataforma. Solicitá el acceso a un administrador.",
  NOT_IN_ALLOWED_GROUP:
    "Tu usuario no tiene asignado el grupo de acceso a SIPRECOM. Solicitalo a tu administrador de YPF.",
  // La API arma un texto según el método real del usuario, pero ese texto no
  // llega hasta acá: el callback propaga solo el code, a propósito.
  WRONG_LOGIN_METHOD:
    "Tu cuenta no está habilitada para ingresar por esta vía. Pedile a un administrador que revise tu método de ingreso.",
  MISSING_EMAIL_CLAIM:
    "El proveedor de identidad no envió tu email. Contactá a un administrador.",
  INVALID_STATE: "La sesión de login expiró. Volvé a intentar.",
  INVALID_NONCE: "La sesión de login no es válida. Volvé a intentar.",
  INVALID_ID_TOKEN: "La sesión de login no es válida. Volvé a intentar.",
  INVALID_ACCESS_TOKEN: "La sesión de login no es válida. Volvé a intentar.",
  IDP_ERROR: "No se pudo completar el ingreso.",
  IDP_UNREACHABLE:
    "No se pudo contactar al proveedor de identidad. Reintentá en unos minutos.",
  API_UNREACHABLE: "No se pudo contactar al servidor. Reintentá en unos minutos.",
  TOKEN_EXCHANGE_FAILED: "No se pudo completar el ingreso.",
  FEDERATION_NOT_CONFIGURED:
    "Este método de ingreso no está configurado en este sitio.",
  CANCELLED: "Cancelaste el ingreso.",
  INVALID_APP_REQUEST:
    "La app abrió el ingreso con datos incompletos. Cerrá esta ventana y volvé a intentar desde la app.",
}
