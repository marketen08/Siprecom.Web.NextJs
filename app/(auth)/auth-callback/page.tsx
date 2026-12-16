"use client"

import { useEffect, useRef, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { InteractionStatus } from "@azure/msal-browser"
import { useAuthStore } from "@/store/auth-store"
import { loginRequest } from "@/lib/msal-config"
import { useMsalEstado } from "@/components/msal-provider"
import { MARCA_LOGIN_APP } from "@/lib/login-app"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

/**
 * Esta página es el aterrizaje del redirect de Microsoft, así que solo se alcanza
 * durante un login con MSAL. En un sitio sin Microsoft configurado no hay contexto
 * de MSAL montado y el `useMsal()` de adentro tiraría — por eso el chequeo va en
 * un wrapper: los hooks no se pueden llamar condicionalmente, pero un componente
 * sí se puede no renderizar.
 */
export default function AuthCallbackPage() {
  const { disponible } = useMsalEstado()

  if (!disponible) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Ingreso no disponible</CardTitle>
          <CardDescription>
            El ingreso con Microsoft no está habilitado en este sitio.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button className="w-full" onClick={() => (window.location.href = "/login")}>
            Volver al inicio de sesión
          </Button>
        </CardContent>
      </Card>
    )
  }

  return <AuthCallbackConMsal />
}

function AuthCallbackConMsal() {
  const { instance, inProgress } = useMsal()
  const setUser = useAuthStore((s) => s.setUser)
  const [status, setStatus] = useState<string>("Iniciando sesión...")
  const [error, setError] = useState<string | null>(null)
  // True cuando el backend rechazó por allowlist (usuario no dado de alta).
  // Cambia el título/encuadre del mensaje, no es un error técnico.
  const [sinAcceso, setSinAcceso] = useState(false)
  // Modo app: a dónde volver (con el código o con el error). Se muestra además
  // como botón, porque algunos navegadores no abren la app desde una navegación
  // que no sale de un toque del usuario.
  const [vueltaApp, setVueltaApp] = useState<string | null>(null)
  const triggered = useRef(false)

  useEffect(() => {
    if (inProgress !== InteractionStatus.None) return
    if (triggered.current) return
    triggered.current = true

    const account = instance.getAllAccounts()[0]
    if (!account) {
      setError("No se obtuvo cuenta de Microsoft. Volvé a intentar.")
      return
    }

    instance.setActiveAccount(account)
    setStatus("Validando con el backend...")

    // La marca la deja /app-login antes de ir a Microsoft. Se consume acá para
    // que un login web posterior en esta misma pestaña no herede el modo app.
    const esApp = sessionStorage.getItem(MARCA_LOGIN_APP) === "1"
    sessionStorage.removeItem(MARCA_LOGIN_APP)

    instance
      .acquireTokenSilent({ ...loginRequest, account })
      .then(async (result) => {
        if (!result.idToken) throw new Error("Microsoft no devolvió id_token")

        const res = await fetch("/api/auth/microsoft", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ idToken: result.idToken, app: esApp }),
        })

        if (!res.ok) {
          const err = await res.json().catch(() => ({}))
          if (typeof err.redirect === "string") setVueltaApp(err.redirect)
          // Allowlist: el usuario no está dado de alta. No es un error técnico —
          // mostramos la pantalla de "solicitar acceso".
          if (res.status === 403 && err.code === "ACCESS_NOT_PROVISIONED") {
            setSinAcceso(true)
            setError(err.message ?? "Tu cuenta no está habilitada en la plataforma.")
            return
          }
          throw new Error(err.message ?? `Backend respondió ${res.status}`)
        }

        const data = await res.json()
        if (typeof data.redirect === "string") {
          setVueltaApp(data.redirect)
          setStatus("Listo. Volviendo a la app...")
          window.location.href = data.redirect
          return
        }
        setUser(data.user)
        window.location.href = "/dashboard"
      })
      .catch((err: unknown) => {
        const e = err as { message?: string; errorCode?: string }
        setError(`${e?.errorCode ? `[${e.errorCode}] ` : ""}${e?.message ?? "Error desconocido"}`)
      })
  }, [instance, inProgress, setUser])

  if (error) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{sinAcceso ? "Acceso no habilitado" : "No se pudo iniciar sesión"}</CardTitle>
          <CardDescription className="whitespace-pre-wrap wrap-break-word">{error}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {vueltaApp && (
            <Button className="w-full" onClick={() => (window.location.href = vueltaApp)}>
              Volver a la app
            </Button>
          )}
          <Button
            className="w-full"
            variant={vueltaApp ? "outline" : "default"}
            onClick={async () => {
              try {
                // Cerramos la sesión local de MSAL: sin esto el SSO de Microsoft
                // re-loguearía solo y volvería a rebotar acá.
                await instance.clearCache()
              } catch {}
              window.location.href = "/login"
            }}
          >
            Volver al login
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Iniciando sesión...</CardTitle>
        <CardDescription>{status}</CardDescription>
      </CardHeader>
      {vueltaApp && (
        <CardContent>
          <Button className="w-full" onClick={() => (window.location.href = vueltaApp)}>
            Abrir la app
          </Button>
        </CardContent>
      )}
    </Card>
  )
}
