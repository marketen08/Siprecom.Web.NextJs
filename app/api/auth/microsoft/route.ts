import { NextRequest, NextResponse } from "next/server"
import { decodeJWT } from "@/lib/utils"
import type { BackendAuthResponse } from "@/types/auth"
import { headersIpCliente } from "@/lib/server/ip-cliente"
import {
  borrarHandoff,
  headersPlataforma,
  leerHandoff,
  urlConCodigo,
  urlDeVuelta,
} from "@/lib/server/app-handoff"

const API_URL = process.env.API_URL

export async function POST(request: NextRequest) {
  const { idToken, app } = await request.json()

  if (!idToken) {
    return NextResponse.json({ message: "idToken requerido" }, { status: 400 })
  }

  // Modo app: solo si la página lo pidió (el login arrancó en /app-login) Y está
  // la cookie del pedido. Las dos cosas: la cookie sola podría quedar de un
  // intento anterior y secuestrar un login web normal hecho después.
  const handoff = app === true ? leerHandoff(request) : null

  const backendRes = await fetch(`${API_URL}/auth/microsoft`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headersIpCliente(request),
      ...(handoff ? headersPlataforma(handoff) : {}),
    },
    body: JSON.stringify({ IdToken: idToken }),
  })

  if (!backendRes.ok) {
    const error = await backendRes.json().catch(() => ({}))
    const res = NextResponse.json(
      {
        message: error.error ?? error.message ?? "No se pudo iniciar sesión con Microsoft",
        code: error.code,
        details: error.details,
        // En modo app la página ofrece volver a la app con el error.
        ...(handoff
          ? { redirect: urlDeVuelta(handoff, { error: error.code ?? "LOGIN_FAILED" }) }
          : {}),
      },
      { status: backendRes.status }
    )
    if (handoff) borrarHandoff(res)
    return res
  }

  const data: BackendAuthResponse = await backendRes.json()

  // Modo app: la sesión es de la app, no de este navegador. No dejamos cookies;
  // devolvemos a dónde navegar para volver a la app con el código.
  if (handoff) {
    const res = NextResponse.json({ redirect: await urlConCodigo(request, handoff, data.refreshToken) })
    borrarHandoff(res)
    return res
  }
  const jwt = decodeJWT(data.accessToken)
  const email = jwt["email"] as string
  // El backend emite el claim como "roles" (array, ya expandido por jerarquía).
  // Antes se leía la URI de ClaimTypes.Role que NO existe en el token.
  const roles = jwt["roles"] as string | string[] | undefined

  const response = NextResponse.json({
    user: {
      email,
      roles: Array.isArray(roles) ? roles : roles ? [roles] : [],
    },
  })

  const cookieOpts = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
  }

  response.cookies.set("accessToken", data.accessToken, {
    ...cookieOpts,
    maxAge: 60 * 60,
  })
  response.cookies.set("refreshToken", data.refreshToken, {
    ...cookieOpts,
    maxAge: 60 * 60 * 24 * 15,
  })

  return response
}
