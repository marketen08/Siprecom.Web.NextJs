import crypto from "node:crypto"

/**
 * Federación OIDC con el IDP del cliente (YPF / IBM Verify), flujo Authorization
 * Code + PKCE con cliente confidencial.
 *
 * Este módulo es el BFF: el client secret vive acá y el canje del código ocurre
 * server-side. El browser nunca ve un token del IDP — solo la cookie de sesión de
 * SIPRECOM, igual que en el login con mail y contraseña.
 *
 * La validación de los tokens NO se hace acá: se delega a la API .NET
 * (POST /auth/ypf), que es la que tiene el JWKS y decide si el usuario entra.
 *
 * Ver Siprecom.Server.Api/Docs/federacion-de-usuarios-mails-ypf.txt
 */

export const YPF_AUTHORITY = (process.env.YPF_AUTHORITY ?? "").replace(/\/+$/, "")
export const YPF_CLIENT_ID = process.env.YPF_CLIENT_ID ?? ""

/**
 * YPF_CS y no YPF_CLIENT_SECRET: la policy del tenant Tepsi bloquea Application
 * Settings que tengan "Secret" (o Key/Password/Connection) en el nombre — el mismo
 * motivo por el que el backend usa ABS_CS. YPF_CLIENT_SECRET queda como fallback
 * para .env.local en desarrollo, donde esa policy no aplica.
 */
export const YPF_CLIENT_SECRET =
  process.env.YPF_CS ?? process.env.YPF_CLIENT_SECRET ?? ""

/** Scopes básicos de OIDC: YPF confirmó que los claims viajan en el id_token. */
export const YPF_SCOPE = process.env.YPF_SCOPE ?? "openid profile email"

/** Si falta cualquiera de los tres, el sitio no tiene federación (no es un error). */
export function ypfHabilitada(): boolean {
  return Boolean(YPF_AUTHORITY && YPF_CLIENT_ID && YPF_CLIENT_SECRET)
}

/**
 * Origen público de la app.
 *
 * En Railway (y detrás de cualquier proxy) el origin que Next deriva de la request
 * puede ser el interno del contenedor, no el que ve el usuario. Eso rompe dos cosas
 * distintas: el redirect_uri que mandamos al IDP —que tiene que coincidir EXACTO
 * con el registrado— y los redirects a /dashboard y /login, que terminarían
 * apuntando a un host que el browser no puede resolver.
 *
 * Por eso preferimos siempre la URL configurada y dejamos el origin de la request
 * como último recurso (sirve en desarrollo local, donde no hay proxy).
 */
export function origenPublico(origenRequest: string): string {
  const configurado = (process.env.APP_ORIGIN || process.env.NEXT_PUBLIC_APP_URL || "").trim()
  if (!configurado) return origenRequest.replace(/\/+$/, "")

  const sinBarraFinal = configurado.replace(/\/+$/, "")

  // Un hostname pelado ("test-ypf.siprecom.com" en vez de "https://test-ypf...")
  // produce URLs invalidas sin que nada falle a la vista: el redirect_uri no
  // matchea el registrado en el IDP y los NextResponse.redirect apuntan a
  // cualquier lado. Es un error de config facil de cometer y molesto de
  // diagnosticar, asi que lo normalizamos y dejamos rastro en el log.
  if (!/^https?:\/\//i.test(sinBarraFinal)) {
    console.warn(
      `[ypf-oidc] APP_ORIGIN/NEXT_PUBLIC_APP_URL sin esquema ("${sinBarraFinal}"). ` +
        "Asumo https://. Corregilo en la config del servicio."
    )
    return `https://${sinBarraFinal}`
  }

  return sinBarraFinal
}

/** Tiene que coincidir EXACTO con la URI registrada en el IDP. */
export function redirectUri(origenRequest: string): string {
  return (
    process.env.YPF_REDIRECT_URI ||
    `${origenPublico(origenRequest)}/api/auth/callback`
  )
}

/**
 * URI de post-logout, o null si este sitio no tiene una registrada en el IDP.
 *
 * IBM Verify valida este parametro contra una lista propia del cliente, SEPARADA
 * de la de redirect URIs de login, y rechaza con 400 CSIAQ0167E cualquier valor
 * que no este en ella — incluso la URI de login, que si esta registrada.
 * Comprobado contra los dos tenants: el cliente de TEST la tiene cargada (el
 * rplogout devuelve 303 a nuestro callback) y el de PRODUCCION la tiene vacia
 * (devuelve 400).
 *
 * Por eso ya NO se deriva de APP_ORIGIN. Mandar un valor no registrado no degrada
 * el logout: lo ROMPE. El IDP muestra su pagina de error, no procesa el cierre y
 * la sesion federada queda viva, asi que el proximo "Ingresar con YPF" entra sin
 * pedir credenciales — justo lo que el logout federado venia a evitar. Omitiendo
 * el parametro, en cambio, el IDP si cierra la sesion y muestra su propia
 * pantalla "OAuth/OIDC Logout - Summary".
 *
 * Definir la variable es afirmar que el IDP ya tiene esa URI registrada en ESE
 * cliente. Si no esta, el logout funciona igual: el usuario queda en la pantalla
 * del IDP en vez de volver a /login.
 */
export function postLogoutRedirectUri(): string | null {
  return (process.env.YPF_POST_LOGOUT_REDIRECT_URI || "").trim() || null
}

// --- Discovery --------------------------------------------------------------

export interface OidcDiscovery {
  issuer: string
  authorization_endpoint: string
  token_endpoint: string
  end_session_endpoint?: string
  token_endpoint_auth_methods_supported?: string[]
}

// Cache en memoria del proceso: el well-known cambia muy de vez en cuando y
// bajarlo en cada login agrega latencia y un punto de falla por request.
let cache: { doc: OidcDiscovery; expira: number } | null = null
const TTL_MS = 60 * 60 * 1000

export async function getDiscovery(): Promise<OidcDiscovery> {
  const ahora = Date.now()
  if (cache && cache.expira > ahora) return cache.doc

  const url = `${YPF_AUTHORITY}/.well-known/openid-configuration`
  const res = await fetch(url, { cache: "no-store" })
  if (!res.ok) {
    throw new Error(`No se pudo leer el well-known del IDP (${res.status}) en ${url}`)
  }
  const doc = (await res.json()) as OidcDiscovery
  cache = { doc, expira: ahora + TTL_MS }
  return doc
}

// --- PKCE y valores de un solo uso ------------------------------------------

const b64url = (b: Buffer) => b.toString("base64url")

/** 32 bytes → 43 chars base64url, dentro del rango que pide RFC 7636. */
export const nuevoCodeVerifier = () => b64url(crypto.randomBytes(32))

export const codeChallengeDe = (verifier: string) =>
  b64url(crypto.createHash("sha256").update(verifier).digest())

/** Para state y nonce. */
export const nuevoRandom = () => b64url(crypto.randomBytes(16))

// --- Cookies temporales del flujo -------------------------------------------

export const COOKIE_STATE = "ypf_state"
export const COOKIE_VERIFIER = "ypf_verifier"
export const COOKIE_NONCE = "ypf_nonce"

/**
 * Marca que ESTE flujo lo arrancó una app (/app-login → /api/auth/ypf/login?app=1).
 * Es parte del flujo, como el state: muere en el callback. Sin ella, el callback
 * no entra en modo app aunque haya quedado la cookie del pedido de la app.
 */
export const COOKIE_FLUJO_APP = "ypf_app"

/**
 * Marca que ESTA sesión entró por el IDP federado.
 *
 * Sin esto, el logout mandaba al end_session del IDP a cualquiera que cerrara
 * sesión en un sitio con federación habilitada — incluido quien había entrado con
 * mail y contraseña, que no tiene ninguna sesión que cerrar allá. Vive lo mismo
 * que el refreshToken.
 */
export const COOKIE_SESION_YPF = "ypf_sesion"

/**
 * sameSite "lax" es obligatorio acá: el callback llega como navegación top-level
 * desde el dominio del IDP. Con "strict" el browser no manda estas cookies y el
 * flujo falla siempre con INVALID_STATE.
 */
export const COOKIE_FLUJO = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 10 * 60,
}

export const COOKIE_BORRAR = { ...COOKIE_FLUJO, maxAge: 0 }

/**
 * Header o body para autenticar el cliente en el token endpoint. Preferimos
 * client_secret_basic si el IDP lo declara; si no, mandamos las credenciales en
 * el body. Elegirlo mal devuelve 401 sin más detalle, así que lo resolvemos con
 * lo que publica el well-known en vez de asumir.
 */
export function authDelCliente(disc: OidcDiscovery): {
  headers: Record<string, string>
  bodyExtra: Record<string, string>
} {
  const metodos = disc.token_endpoint_auth_methods_supported ?? []
  const usaBasic = metodos.includes("client_secret_basic")

  if (usaBasic) {
    const cred = Buffer.from(
      `${encodeURIComponent(YPF_CLIENT_ID)}:${encodeURIComponent(YPF_CLIENT_SECRET)}`
    ).toString("base64")
    return {
      headers: { Authorization: `Basic ${cred}` },
      bodyExtra: { client_id: YPF_CLIENT_ID },
    }
  }

  return {
    headers: {},
    bodyExtra: { client_id: YPF_CLIENT_ID, client_secret: YPF_CLIENT_SECRET },
  }
}
