import { NextRequest, NextResponse } from "next/server"
import { leerHandoff, redirigirALaApp, urlDeVuelta } from "@/lib/server/app-handoff"
import { origenPublico } from "@/lib/ypf-oidc"

export const dynamic = "force-dynamic"

/** GET /api/auth/app/cancelar — el usuario eligió volver a la app sin entrar. */
export async function GET(request: NextRequest) {
  const h = leerHandoff(request)
  if (!h) return NextResponse.redirect(new URL("/login", origenPublico(request.nextUrl.origin)))
  return redirigirALaApp(urlDeVuelta(h, { error: "CANCELLED" }))
}
