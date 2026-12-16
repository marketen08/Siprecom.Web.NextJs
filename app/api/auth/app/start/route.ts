import { NextRequest, NextResponse } from "next/server"
import { guardarHandoff, leerPedidoApp } from "@/lib/server/app-handoff"
import { origenPublico } from "@/lib/ypf-oidc"

export const dynamic = "force-dynamic"

/**
 * GET /api/auth/app/start?plataforma=mobile|windows&challenge=...&puerto=...
 *
 * Primera parada de la app. Guarda el pedido en una cookie y muestra la pantalla
 * de ingreso para apps (solo los botones federados). Lo que pase después es el
 * login federado de siempre; los callbacks miran esta cookie para saber que al
 * final tienen que volver a la app en vez de dejar la sesión web.
 */
export async function GET(request: NextRequest) {
  const origen = origenPublico(request.nextUrl.origin)
  const pedido = leerPedidoApp(request.nextUrl.searchParams)

  // Con un pedido mal armado no sabemos a dónde volver: lo mostramos en la web.
  if (!pedido) {
    return NextResponse.redirect(new URL("/app-login?error=INVALID_APP_REQUEST", origen))
  }

  const res = NextResponse.redirect(new URL("/app-login", origen))
  guardarHandoff(res, pedido)
  return res
}
