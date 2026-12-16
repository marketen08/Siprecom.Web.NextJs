"use client"

import Image from "next/image"
import { useState } from "react"
import { Loader2 } from "lucide-react"

import { useMounted } from "@/lib/use-mounted"
import { useMsalEstado } from "@/components/msal-provider"
import { useMetodosLogin } from "@/features/auth/api/use-metodos-login"
import { BotonLoginMicrosoft } from "@/components/boton-login-microsoft"
import { BotonLoginGoogle } from "@/components/boton-login-google"
import { ERRORES_FEDERADOS } from "@/lib/errores-federados"
import { MARCA_LOGIN_APP } from "@/lib/login-app"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"

/**
 * Ingreso para las apps de celular y de Windows.
 *
 * La app abre el navegador del sistema en /api/auth/app/start, que deja la
 * cookie del pedido y trae acá. Solo se ofrecen los métodos federados: el de
 * mail y contraseña la app lo tiene en su propia pantalla. Cada botón arranca el
 * mismo flujo que la web, marcado como "app", y el callback vuelve a la app con
 * un código de un solo uso en vez de abrir la sesión en este navegador.
 *
 * Es pública (proxy.ts) y no redirige al dashboard aunque el navegador tenga
 * sesión web: la sesión de la web no es la de la app.
 */
export default function AppLoginPage() {
  const { disponible: msalDisponible } = useMsalEstado()
  const { data: metodos, isLoading } = useMetodosLogin()

  const mostrarMicrosoft = Boolean(metodos?.microsoft && msalDisponible)
  const mostrarYpf = Boolean(metodos?.ypf)
  const mostrarGoogle = Boolean(metodos?.google)
  const ninguno = !isLoading && !mostrarMicrosoft && !mostrarYpf && !mostrarGoogle

  const mounted = useMounted()
  const codigoError = mounted ? new URLSearchParams(window.location.search).get("error") : null
  const error = codigoError ? (ERRORES_FEDERADOS[codigoError] ?? "No se pudo iniciar sesión.") : null

  const [msRedirigiendo, setMsRedirigiendo] = useState(false)
  const [ypfRedirigiendo, setYpfRedirigiendo] = useState(false)
  const [googleRedirigiendo, setGoogleRedirigiendo] = useState(false)
  const [errorMs, setErrorMs] = useState<string | null>(null)
  const ocupado = msRedirigiendo || ypfRedirigiendo || googleRedirigiendo

  return (
    <Card className="w-full max-w-md space-y-5 p-6 sm:p-8">
      <div className="flex justify-center">
        <Image src="/logosiprecom.png" alt="Siprecom" width={140} height={42} priority className="h-10 w-auto" />
      </div>

      <div className="space-y-1.5 text-center">
        <h1 className="text-xl font-bold tracking-tight text-gray-900">Ingresar a la app</h1>
        <p className="text-sm text-muted-foreground">
          Elegí con qué cuenta entrar. Al terminar volvés a la app.
        </p>
      </div>

      {(error || errorMs) && (
        <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {error ?? errorMs}
        </div>
      )}

      {isLoading && (
        <div className="flex justify-center py-4">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      )}

      {ninguno && (
        <p className="text-center text-sm text-muted-foreground">
          Este sitio no tiene ingreso con Microsoft, Google ni YPF habilitado.
        </p>
      )}

      <div className="space-y-3">
        {mostrarMicrosoft && (
          <BotonLoginMicrosoft
            disabled={ocupado}
            redirigiendo={msRedirigiendo}
            onRedirigiendoChange={setMsRedirigiendo}
            onError={setErrorMs}
            antesDeRedirigir={() => sessionStorage.setItem(MARCA_LOGIN_APP, "1")}
          />
        )}

        {mostrarGoogle && (
          <BotonLoginGoogle
            app
            disabled={ocupado}
            redirigiendo={googleRedirigiendo}
            onRedirigiendoChange={setGoogleRedirigiendo}
          />
        )}

        {mostrarYpf && (
          <Button
            type="button"
            variant="outline"
            className="w-full gap-2"
            disabled={ocupado}
            onClick={() => {
              setYpfRedirigiendo(true)
              window.location.href = "/api/auth/ypf/login?app=1"
            }}
          >
            {ypfRedirigiendo && <Loader2 className="h-4 w-4 animate-spin" />}
            {ypfRedirigiendo ? "Redirigiendo a YPF..." : "Continuar con YPF"}
          </Button>
        )}
      </div>

      {codigoError !== "INVALID_APP_REQUEST" && (
        <div className="text-center">
          <a href="/api/auth/app/cancelar" className="text-xs text-muted-foreground hover:underline">
            Cancelar y volver a la app
          </a>
        </div>
      )}
    </Card>
  )
}
