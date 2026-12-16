import { NextRequest, NextResponse } from "next/server"
import type { BackendAuthResponse } from "@/types/auth"
import { decodeJWT } from "@/lib/utils"
import { headersIpCliente } from "@/lib/server/ip-cliente"
import {
  type HandoffApp,
  headersPlataforma,
  leerHandoff,
  redirigirALaApp,
  urlConCodigo,
  urlDeVuelta,
} from "@/lib/server/app-handoff"
import { COOKIE_BORRAR, origenPublico } from "@/lib/ypf-oidc"
import {
  COOKIE_G_APP,
  COOKIE_G_NONCE,
  COOKIE_G_STATE,
  COOKIE_G_VERIFIER,
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  GOOGLE_TOKEN,
  googleHabilitado,
  googleRedirectUri,
} from "@/lib/google-oidc"

export const dynamic = "force-dynamic"

const API_URL = process.env.API_URL

const COOKIE_SESION = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
}

function borrarCookiesDelFlujo(res: NextResponse) {
  res.cookies.set(COOKIE_G_STATE, "", COOKIE_BORRAR)
  res.cookies.set(COOKIE_G_NONCE, "", COOKIE_BORRAR)
  res.cookies.set(COOKIE_G_VERIFIER, "", COOKIE_BORRAR)
  res.cookies.set(COOKIE_G_APP, "", COOKIE_BORRAR)
}

function handoffDelFlujo(request: NextRequest): HandoffApp | null {
  if (request.cookies.get(COOKIE_G_APP)?.value !== "1") return null
  return leerHandoff(request)
}

function volverConError(request: NextRequest, code: string) {
  const handoff = handoffDelFlujo(request)
  const res = handoff
    ? redirigirALaApp(urlDeVuelta(handoff, { error: code }))
    : NextResponse.redirect(
        new URL(`/login?error=${encodeURIComponent(code)}`, origenPublico(request.nextUrl.origin))
      )
  borrarCookiesDelFlujo(res)
  return res
}

/**
 * GET /api/auth/google/callback — vuelta de Google con el authorization code.
 * Canjea el code (server-side, con secret y PKCE), le pasa el id_token a la API
 * y deja la sesión de SIPRECOM (o, en modo app, vuelve a la app con un código).
 */
export async function GET(request: NextRequest) {
  if (!googleHabilitado()) return volverConError(request, "FEDERATION_NOT_CONFIGURED")

  const params = request.nextUrl.searchParams
  if (params.get("error")) {
    // access_denied = el usuario canceló en la pantalla de Google.
    console.warn("[google-callback] Google devolvió error:", params.get("error"))
    return volverConError(request, params.get("error") === "access_denied" ? "CANCELLED" : "IDP_ERROR")
  }

  const code = params.get("code")
  const state = params.get("state")
  const stateCookie = request.cookies.get(COOKIE_G_STATE)?.value
  const verifier = request.cookies.get(COOKIE_G_VERIFIER)?.value
  const nonce = request.cookies.get(COOKIE_G_NONCE)?.value

  if (!code || !state || !stateCookie || state !== stateCookie || !verifier || !nonce) {
    console.warn("[google-callback] state/verifier inválido o ausente.")
    return volverConError(request, "INVALID_STATE")
  }

  const origen = origenPublico(request.nextUrl.origin)

  let idToken: string | undefined
  try {
    const tokenRes = await fetch(GOOGLE_TOKEN, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: googleRedirectUri(origen),
        code_verifier: verifier,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
      }),
      cache: "no-store",
    })
    if (!tokenRes.ok) {
      console.error("[google-callback] token endpoint", tokenRes.status, await tokenRes.text().catch(() => ""))
      return volverConError(request, "TOKEN_EXCHANGE_FAILED")
    }
    idToken = ((await tokenRes.json()) as { id_token?: string }).id_token
  } catch (e) {
    console.error("[google-callback] error de red contra Google:", e)
    return volverConError(request, "IDP_UNREACHABLE")
  }

  if (!idToken) return volverConError(request, "TOKEN_EXCHANGE_FAILED")

  // El nonce lo chequeamos acá porque la API no lo recibe. Decodificar sin
  // verificar firma es aceptable en este punto: el token llegó directo del token
  // endpoint de Google por TLS (OIDC Core 3.1.3.7), y la API verifica la firma.
  try {
    if (decodeJWT(idToken)["nonce"] !== nonce) return volverConError(request, "INVALID_NONCE")
  } catch {
    return volverConError(request, "INVALID_ID_TOKEN")
  }

  const handoff = handoffDelFlujo(request)
  let backendRes: Response
  try {
    backendRes = await fetch(`${API_URL}/auth/google`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...headersIpCliente(request),
        ...(handoff ? headersPlataforma(handoff) : {}),
      },
      body: JSON.stringify({ id_token: idToken }),
      cache: "no-store",
    })
  } catch (e) {
    console.error("[google-callback] no se pudo contactar a la API:", e)
    return volverConError(request, "API_UNREACHABLE")
  }

  if (!backendRes.ok) {
    const err = (await backendRes.json().catch(() => ({}))) as { code?: string }
    console.warn("[google-callback] la API rechazó el login:", backendRes.status, err.code)
    return volverConError(request, err.code ?? "LOGIN_FAILED")
  }

  const data: BackendAuthResponse = await backendRes.json()

  if (handoff) {
    const res = redirigirALaApp(await urlConCodigo(request, handoff, data.refreshToken))
    borrarCookiesDelFlujo(res)
    return res
  }

  const res = NextResponse.redirect(new URL("/dashboard", origen))
  res.cookies.set("accessToken", data.accessToken, { ...COOKIE_SESION, maxAge: 60 * 60 })
  res.cookies.set("refreshToken", data.refreshToken, { ...COOKIE_SESION, maxAge: 60 * 60 * 24 * 15 })
  borrarCookiesDelFlujo(res)
  return res
}
