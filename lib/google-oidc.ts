import crypto from "node:crypto"

/**
 * Login con Google por el BFF: Authorization Code + PKCE con cliente
 * confidencial, igual que la federación de YPF (lib/ypf-oidc.ts). El client
 * secret vive acá y el canje del código es server-side; el browser solo ve la
 * cookie de sesión de SIPRECOM.
 *
 * La validación del id_token la hace la API (POST /auth/google): firma, issuer,
 * audiencia contra Google:ClientId, mail verificado y que el usuario esté dado
 * de alta con método Google. Por eso GOOGLE_CLIENT_ID tiene que ser el MISMO
 * client ID que Google:ClientId en la API.
 */

export const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID ?? ""

/** GOOGLE_CS por la misma policy de nombres que YPF_CS (ver lib/ypf-oidc.ts). */
export const GOOGLE_CLIENT_SECRET =
  process.env.GOOGLE_CS ?? process.env.GOOGLE_CLIENT_SECRET ?? ""

export const GOOGLE_AUTHORIZE = "https://accounts.google.com/o/oauth2/v2/auth"
export const GOOGLE_TOKEN = "https://oauth2.googleapis.com/token"
export const GOOGLE_SCOPE = "openid email profile"

export function googleHabilitado(): boolean {
  return Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET)
}

/**
 * Tiene que estar EXACTO en "Authorized redirect URIs" del cliente OAuth en
 * Google Cloud.
 */
export function googleRedirectUri(origenPublico: string): string {
  return process.env.GOOGLE_REDIRECT_URI || `${origenPublico}/api/auth/google/callback`
}

export const COOKIE_G_STATE = "google_state"
export const COOKIE_G_VERIFIER = "google_verifier"
export const COOKIE_G_NONCE = "google_nonce"
/** El flujo lo arrancó una app (ver lib/server/app-handoff.ts). */
export const COOKIE_G_APP = "google_app"

const b64url = (b: Buffer) => b.toString("base64url")
export const nuevoVerifier = () => b64url(crypto.randomBytes(32))
export const challengeDe = (v: string) =>
  b64url(crypto.createHash("sha256").update(v).digest())
export const nuevoRandom = () => b64url(crypto.randomBytes(16))
