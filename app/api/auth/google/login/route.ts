import { NextRequest, NextResponse } from "next/server"
import { COOKIE_FLUJO, origenPublico } from "@/lib/ypf-oidc"
import {
  COOKIE_G_APP,
  COOKIE_G_NONCE,
  COOKIE_G_STATE,
  COOKIE_G_VERIFIER,
  GOOGLE_AUTHORIZE,
  GOOGLE_CLIENT_ID,
  GOOGLE_SCOPE,
  challengeDe,
  googleHabilitado,
  googleRedirectUri,
  nuevoRandom,
  nuevoVerifier,
} from "@/lib/google-oidc"

export const dynamic = "force-dynamic"

/**
 * GET /api/auth/google/login[?app=1] — arranca el login con Google.
 * Mismo esquema que /api/auth/ypf/login: state, nonce y verifier en cookies.
 */
export async function GET(request: NextRequest) {
  const origen = origenPublico(request.nextUrl.origin)
  const esApp = request.nextUrl.searchParams.get("app") === "1"

  if (!googleHabilitado()) {
    const pantalla = esApp ? "/app-login" : "/login"
    return NextResponse.redirect(new URL(`${pantalla}?error=FEDERATION_NOT_CONFIGURED`, origen))
  }

  const state = nuevoRandom()
  const nonce = nuevoRandom()
  const verifier = nuevoVerifier()

  const authorize = new URL(GOOGLE_AUTHORIZE)
  authorize.searchParams.set("response_type", "code")
  authorize.searchParams.set("client_id", GOOGLE_CLIENT_ID)
  authorize.searchParams.set("redirect_uri", googleRedirectUri(origen))
  authorize.searchParams.set("scope", GOOGLE_SCOPE)
  authorize.searchParams.set("state", state)
  authorize.searchParams.set("nonce", nonce)
  authorize.searchParams.set("code_challenge", challengeDe(verifier))
  authorize.searchParams.set("code_challenge_method", "S256")
  // Que Google deje elegir la cuenta: el que tiene varias suele tener abierta
  // la personal, y no es la dada de alta.
  authorize.searchParams.set("prompt", "select_account")

  const res = NextResponse.redirect(authorize)
  res.cookies.set(COOKIE_G_STATE, state, COOKIE_FLUJO)
  res.cookies.set(COOKIE_G_NONCE, nonce, COOKIE_FLUJO)
  res.cookies.set(COOKIE_G_VERIFIER, verifier, COOKIE_FLUJO)
  if (esApp) res.cookies.set(COOKIE_G_APP, "1", COOKIE_FLUJO)
  return res
}
