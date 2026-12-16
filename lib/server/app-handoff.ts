import { NextResponse, type NextRequest } from "next/server"
import { headersIpCliente } from "@/lib/server/ip-cliente"

/**
 * Login federado para las apps (celular y Windows).
 *
 * Las apps no hablan con los IDP. Abren el navegador del sistema en
 * /api/auth/app/start, y desde ahí el usuario hace el MISMO login federado que la
 * web (Microsoft, Google o YPF), con los mismos redirect URIs ya registrados. Al
 * final, en vez de dejar las cookies de la web, el BFF le pide a la API un código
 * de un solo uso atado al code_challenge de la app y se lo devuelve por la URL de
 * vuelta. La app lo canjea en POST /auth/app/canje con su code_verifier.
 *
 * Es el patrón de RFC 8252 + PKCE (RFC 7636): el código viaja por una URL que otra
 * app del dispositivo podría ver, pero sin el verifier no sirve.
 *
 * Qué NO hace el modo app: no deja la sesión web abierta en ese navegador. El
 * usuario que entró desde la app no queda logueado en la web por eso.
 */

export type PlataformaApp = "mobile" | "windows"

export interface HandoffApp {
  plataforma: PlataformaApp
  challenge: string
  /** Solo Windows: el puerto del listener en 127.0.0.1. */
  puerto?: number
}

/** Cookie con el pedido de la app. Vive lo mismo que las del flujo federado. */
export const COOKIE_APP_HANDOFF = "siprecom_app_handoff"

export const COOKIE_APP_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 10 * 60,
}

const COOKIE_APP_BORRAR = { ...COOKIE_APP_OPTS, maxAge: 0 }

// S256 en base64url sin padding: siempre 43 caracteres. Mismo control que la API.
const CHALLENGE_VALIDO = /^[A-Za-z0-9_-]{43}$/

/**
 * Valida lo que manda la app. El destino de vuelta NO viene de la app: para el
 * celular es el esquema configurado acá, y para Windows siempre 127.0.0.1. Así
 * esta ruta no puede usarse para redirigir a un sitio cualquiera.
 */
export function leerPedidoApp(params: URLSearchParams): HandoffApp | null {
  const plataforma = params.get("plataforma")
  const challenge = params.get("challenge") ?? ""
  if (!CHALLENGE_VALIDO.test(challenge)) return null

  if (plataforma === "mobile") return { plataforma, challenge }

  if (plataforma === "windows") {
    const puerto = Number(params.get("puerto"))
    if (!Number.isInteger(puerto) || puerto < 1024 || puerto > 65535) return null
    return { plataforma, challenge, puerto }
  }

  return null
}

export function leerHandoff(request: NextRequest): HandoffApp | null {
  const raw = request.cookies.get(COOKIE_APP_HANDOFF)?.value
  if (!raw) return null
  try {
    const h = JSON.parse(raw) as Partial<HandoffApp>
    const params = new URLSearchParams()
    if (h.plataforma) params.set("plataforma", h.plataforma)
    if (h.challenge) params.set("challenge", h.challenge)
    if (h.puerto) params.set("puerto", String(h.puerto))
    return leerPedidoApp(params)
  } catch {
    return null
  }
}

export function guardarHandoff(res: NextResponse, h: HandoffApp) {
  res.cookies.set(COOKIE_APP_HANDOFF, JSON.stringify(h), COOKIE_APP_OPTS)
}

export function borrarHandoff(res: NextResponse) {
  res.cookies.set(COOKIE_APP_HANDOFF, "", COOKIE_APP_BORRAR)
}

/**
 * Esquema de la app del celular. Tiene que coincidir con el "scheme" de app.json
 * y con el redirect que la app le pasa a openAuthSessionAsync.
 */
function destinoMobile(): string {
  return (process.env.APP_MOBILE_REDIRECT || "siprecommobilernative://auth").trim()
}

/** URL de vuelta a la app, con ?code= o ?error=. */
export function urlDeVuelta(h: HandoffApp, params: Record<string, string>): string {
  const base =
    h.plataforma === "mobile"
      ? destinoMobile()
      : `http://127.0.0.1:${h.puerto}/siprecom-login`
  const url = new URL(base)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  return url.toString()
}

/**
 * Header que le indica a la API en qué "lugar" abrir la sesión.
 *
 * El celular tiene su propio lugar (CurrentSessionIdMobile): entrar desde el
 * celular no cierra la web. La app de Windows no manda nada y comparte el lugar
 * de la web, igual que hoy con mail y contraseña.
 */
export function headersPlataforma(h: HandoffApp): Record<string, string> {
  return h.plataforma === "mobile" ? { "X-Client-Platform": "mobile" } : {}
}

/**
 * Le pide a la API el código de un solo uso para la app. Devuelve la URL de
 * vuelta (con code o con error) para que el que llama decida si redirige o la
 * devuelve como JSON.
 */
export async function urlConCodigo(
  request: NextRequest,
  h: HandoffApp,
  refreshToken: string
): Promise<string> {
  try {
    const res = await fetch(`${process.env.API_URL}/auth/app/codigo`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headersIpCliente(request) },
      body: JSON.stringify({ refreshToken, codeChallenge: h.challenge }),
      cache: "no-store",
    })
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { code?: string }
      console.warn("[app-handoff] la API no emitió el código:", res.status, err.code)
      return urlDeVuelta(h, { error: err.code ?? "HANDOFF_FAILED" })
    }
    const { code } = (await res.json()) as { code: string }
    return urlDeVuelta(h, { code })
  } catch (e) {
    console.error("[app-handoff] no se pudo contactar a la API:", e)
    return urlDeVuelta(h, { error: "API_UNREACHABLE" })
  }
}

/** Redirect final del modo app, borrando la cookie del pedido. */
export function redirigirALaApp(destino: string): NextResponse {
  const res = NextResponse.redirect(destino)
  borrarHandoff(res)
  return res
}
