"use client"

import { useRef, useState, type ComponentType } from "react"
import { useMeetsRole } from "@/lib/use-roles"
import { RehacerTareaDialog } from "@/features/elementos-tareas/components/rehacer-tarea-dialog"
import {
  AlertCircle, Clock, CheckCircle2, XCircle, Ban, BookOpen,
  Loader2, Play, FileText, Upload, Download, FileDown,
  Link2, MoreVertical, Paperclip, PenLine, RotateCcw, RefreshCw, ClipboardCheck,
} from "lucide-react"

import { ESTADO_ELEMENTO_TAREA, type ElementoTarea } from "@/features/elementos-tareas/types"
import { useUploadRegistroArchivo } from "@/features/registros/api/use-registro-archivos"
import { useDownloadProcedimiento } from "@/features/procedimientos/api/use-download-procedimiento"
import { useMarcarCompletadaSinRegistro } from "@/features/elementos-tareas/api/use-marcar-completada-sin-registro"
import { FirmaPanel } from "@/features/registros/components/firma-panel"
import { DependenciasSheet } from "@/features/elementos-tareas/components/dependencias-sheet"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

// ─── Card ────────────────────────────────────────────────────────────────────

interface TareaCardProps {
  tarea: ElementoTarea
  onIniciar: (t: ElementoTarea) => void
  onAbrirFormulario: (t: ElementoTarea) => void
  onCargarPdf: (t: ElementoTarea) => void
  /** El motivo sólo viaja cuando se descarta un registro cerrado con firmas en papel. */
  onReiniciar: (t: ElementoTarea, motivo?: string) => Promise<void>
  isIniciando: boolean
  isReiniciando: boolean
  permitirFisico: boolean
  permitirDigital: boolean
  permiteAdjuntosProyecto: boolean
  permitirDescargarProcedimientos: boolean
  /** Habilita la acción "Marcar completada sin registro". Viene del proyecto. */
  permitirAvanceSinRegistro: boolean
  /**
   * El PDF de la planilla sale con lo que ya se cargó en el formulario digital. Sólo
   * cambia la etiqueta del ítem: la decisión real la toma el backend, que es el único
   * que sabe si el borrador tiene algo cargado. Viene del proyecto.
   */
  planillaImprimeDatosCargados: boolean
  canWrite: boolean
  /** Prefijo opcional para mostrar arriba del código (ej. "Ciclo #3"). */
  prefijoContexto?: string
}

export function TareaCard({
  tarea,
  onIniciar,
  onAbrirFormulario,
  onCargarPdf,
  onReiniciar,
  isIniciando,
  isReiniciando,
  permitirFisico,
  permitirDigital,
  permiteAdjuntosProyecto,
  permitirDescargarProcedimientos,
  permitirAvanceSinRegistro,
  planillaImprimeDatosCargados,
  canWrite,
  prefijoContexto,
}: TareaCardProps) {
  const [showFirmas, setShowFirmas] = useState(false)
  const [reiniciarOpen, setReiniciarOpen] = useState(false)
  // 4 = APROBADO: el registro cerró con las firmas puestas en el papel. Ahí el reinicio
  // pide motivo y el diálogo dice otra cosa, porque lo que se descarta no es un borrador.
  const borraCargaEnPapel = tarea.estado === 4
  const [motivoReiniciar, setMotivoReiniciar] = useState("")
  const [errorReiniciar, setErrorReiniciar] = useState<string | null>(null)
  const [rehacerOpen, setRehacerOpen] = useState(false)
  const [dependenciasOpen, setDependenciasOpen] = useState(false)
  // Rehacer una tarea firmada es Admin. El backend lo exige igual; esto evita
  // ofrecer un ítem que termina en 403.
  const esAdmin = useMeetsRole("Admin")
  // Dialog para "Marcar completada sin registro" — solo si el proyecto permite.
  const [marcarSinRegistroOpen, setMarcarSinRegistroOpen] = useState(false)
  const [observacionSinRegistro, setObservacionSinRegistro] = useState("")
  const [errorSinRegistro, setErrorSinRegistro] = useState<string | null>(null)
  const marcarSinRegistroMutation = useMarcarCompletadaSinRegistro()
  const tieneFirmas = !!tarea.registroId && tarea.firmasTotal > 0
  const adjuntoInputRef = useRef<HTMLInputElement>(null)
  const uploadAdjunto = useUploadRegistroArchivo(tarea.registroId ?? "")
  const [adjuntoError, setAdjuntoError] = useState<string | null>(null)
  const [adjuntoOk, setAdjuntoOk] = useState<string | null>(null)

  const downloadProcedimiento = useDownloadProcedimiento()
  const [procedimientoError, setProcedimientoError] = useState<string | null>(null)
  async function handleDescargarProcedimiento() {
    if (!tarea.procedimientoId) return
    setProcedimientoError(null)
    try {
      await downloadProcedimiento.mutateAsync(tarea.procedimientoId)
    } catch (err) {
      setProcedimientoError((err as Error).message ?? "No se pudo descargar el procedimiento.")
    }
  }

  async function handleAdjuntoFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file || !tarea.registroId) return
    setAdjuntoError(null)
    setAdjuntoOk(null)
    try {
      await uploadAdjunto.mutateAsync(file)
      setAdjuntoOk(`"${file.name}" adjuntado.`)
      setTimeout(() => setAdjuntoOk(null), 3000)
    } catch (err) {
      setAdjuntoError((err as Error).message ?? "No se pudo adjuntar.")
    }
  }

  const puedeAdjuntar = !!tarea.registroId && permiteAdjuntosProyecto && tarea.estado !== 5

  const items = buildTareaMenuItems({
    tarea,
    onIniciar,
    onAbrirFormulario,
    onCargarPdf,
    onAdjuntarArchivo: () => adjuntoInputRef.current?.click(),
    onDescargarProcedimiento: handleDescargarProcedimiento,
    onRequestReiniciar: () => setReiniciarOpen(true),
    onRequestRehacer: () => setRehacerOpen(true),
    onAbrirDependencias: () => setDependenciasOpen(true),
    onMarcarSinRegistro: () => {
      setObservacionSinRegistro("")
      setErrorSinRegistro(null)
      setMarcarSinRegistroOpen(true)
    },
    isIniciando,
    isReiniciando,
    puedeRehacer: esAdmin,
    showFirmas,
    onToggleFirmas: () => setShowFirmas((s) => !s),
    permitirFisico,
    permitirDigital,
    puedeAdjuntar,
    adjuntandoPending: uploadAdjunto.isPending,
    descargandoProcedimientoPending: downloadProcedimiento.isPending,
    permitirDescargarProcedimientos,
    permitirAvanceSinRegistro,
    planillaImprimeDatosCargados,
    canWrite,
  })

  const busy = isIniciando || uploadAdjunto.isPending || downloadProcedimiento.isPending || marcarSinRegistroMutation.isPending

  async function handleConfirmReiniciar() {
    setErrorReiniciar(null)
    try {
      await onReiniciar(tarea, borraCargaEnPapel ? motivoReiniciar : undefined)
      setReiniciarOpen(false)
    } catch (err) {
      // El mensaje del backend es el que explica por qué no se puede ("lo cargó otro
      // usuario", "pasaron más de 24 horas", "tiene firma electrónica"). Antes se
      // descartaba y el diálogo se quedaba abierto sin decir nada.
      setErrorReiniciar((err as Error)?.message ?? "No se pudo reiniciar la tarea.")
    }
  }

  return (
    <div className="rounded-lg border bg-white p-3 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-gray-400">{tarea.codigo}</span>
            {prefijoContexto && (
              <span className="text-[11px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-medium">
                {prefijoContexto}
              </span>
            )}
            {tarea.esCritica && (
              <span className="inline-flex items-center gap-0.5 text-xs text-red-600 font-medium">
                <AlertCircle className="h-3 w-3" /> Crítica
              </span>
            )}
          </div>
          <p className="font-medium text-sm text-gray-900">{tarea.tareaNombre}</p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <EstadoBadge tarea={tarea} />
          {items.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-gray-500"
                    disabled={busy}
                    aria-label="Acciones"
                  />
                }
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <MoreVertical className="h-4 w-4" />
                )}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-52">
                {agruparMenuItems(items).map((bloque, i) =>
                  bloque.kind === "separator" ? (
                    <DropdownMenuSeparator key={`sep-${i}`} />
                  ) : bloque.kind === "grupo" ? (
                    <DropdownMenuGroup key={`grp-${i}`}>
                      <DropdownMenuLabel className="text-[11px] uppercase tracking-wide">
                        {bloque.titulo}
                      </DropdownMenuLabel>
                      {bloque.items.map((item) => (
                        <DropdownMenuItem
                          key={item.label}
                          onClick={item.onSelect}
                          disabled={item.disabled}
                          variant={item.variant}
                        >
                          <item.icon className="h-4 w-4" />
                          {item.label}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuGroup>
                  ) : (
                    <DropdownMenuItem
                      key={bloque.item.label}
                      onClick={bloque.item.onSelect}
                      disabled={bloque.item.disabled}
                      variant={bloque.item.variant}
                    >
                      <bloque.item.icon className="h-4 w-4" />
                      {bloque.item.label}
                    </DropdownMenuItem>
                  )
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      <TareaMeta tarea={tarea} />

      {tarea.motivoRechazo && (
        <p className="text-xs text-red-600 bg-red-50 rounded px-2 py-1">
          Motivo rechazo: {tarea.motivoRechazo}
        </p>
      )}

      {adjuntoError && (
        <p className="text-xs text-red-600 bg-red-50 rounded px-2 py-1">
          {adjuntoError}
        </p>
      )}
      {procedimientoError && (
        <p className="text-xs text-red-600 bg-red-50 rounded px-2 py-1">
          {procedimientoError}
        </p>
      )}
      {adjuntoOk && (
        <p className="text-xs text-green-700 bg-green-50 rounded px-2 py-1">
          {adjuntoOk}
        </p>
      )}

      <input
        ref={adjuntoInputRef}
        type="file"
        hidden
        onChange={handleAdjuntoFileSelected}
      />

      {tieneFirmas && showFirmas && tarea.registroId && (
        <div className="pt-1">
          <FirmaPanel registroId={tarea.registroId} />
        </div>
      )}

      <AlertDialog
        open={reiniciarOpen}
        onOpenChange={(v) => {
          if (isReiniciando) return
          setReiniciarOpen(v)
          if (v) { setMotivoReiniciar(""); setErrorReiniciar(null) }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {borraCargaEnPapel ? "¿Eliminar el registro cargado?" : "¿Reiniciar tarea?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {borraCargaEnPapel ? (
                <>
                  Se eliminará el registro escaneado con sus adjuntos y la tarea volverá
                  a <strong>PENDIENTE</strong> para cargarla de nuevo. El avance retrocede.
                  {" "}
                  <strong>La planilla firmada en papel no se toca</strong>: lo que se borra
                  es la carga en el sistema. Esta acción no se puede deshacer.
                </>
              ) : (
                <>
                  Se descartará el registro actual y todos los valores cargados
                  {tarea.estado === 3 ? " (incluyendo firmas si las hay)" : ""}.
                  La tarea volverá al estado <strong>PENDIENTE</strong> y deberás iniciarla de nuevo.
                  Esta acción no se puede deshacer.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {borraCargaEnPapel && (
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Motivo</label>
              <Textarea
                value={motivoReiniciar}
                onChange={(e) => setMotivoReiniciar(e.target.value)}
                placeholder="Ej.: se escaneó la planilla del elemento de al lado"
                rows={3}
                disabled={isReiniciando}
                autoFocus
              />
              <p className="text-xs text-muted-foreground">
                Queda registrado en la tarea y en el control de cambios.
              </p>
            </div>
          )}
          {errorReiniciar && (
            <p className="text-sm text-destructive bg-destructive/10 border border-destructive/30 rounded-md px-3 py-2 whitespace-pre-line">
              {errorReiniciar}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isReiniciando}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleConfirmReiniciar}
              disabled={
                isReiniciando || (borraCargaEnPapel && motivoReiniciar.trim().length === 0)
              }
            >
              {isReiniciando
                ? "Eliminando..."
                : borraCargaEnPapel ? "Eliminar registro" : "Reiniciar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <RehacerTareaDialog
        open={rehacerOpen}
        onOpenChange={setRehacerOpen}
        elementoTareaId={tarea.id}
        elementoTag={tarea.elementoTag}
        tareaNombre={tarea.tareaNombre}
      />

      <DependenciasSheet
        open={dependenciasOpen}
        onClose={() => setDependenciasOpen(false)}
        elementoTareaId={tarea.id}
        elementoTag={tarea.elementoTag}
        tareaNombre={tarea.tareaNombre}
        elementoId={tarea.elementoId}
      />

      <AlertDialog open={marcarSinRegistroOpen} onOpenChange={(v) => {
        if (!marcarSinRegistroMutation.isPending) setMarcarSinRegistroOpen(v)
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Marcar tarea como completada sin registro?</AlertDialogTitle>
            <AlertDialogDescription>
              La tarea pasará a <strong>completada</strong> sin cargar planilla
              (física ni digital). Se aplicará la configuración de firmas del
              proyecto: si tenés rol de firma y firma guardada en tu perfil, se
              auto-firmarán los slots correspondientes.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2 py-2">
            <label className="text-sm font-medium text-gray-700">
              Motivo / observación <span className="text-xs text-muted-foreground">(opcional)</span>
            </label>
            <Textarea
              value={observacionSinRegistro}
              onChange={(e) => setObservacionSinRegistro(e.target.value)}
              placeholder="Ej: verificación visual sin planilla asociada."
              rows={3}
              disabled={marcarSinRegistroMutation.isPending}
            />
            {errorSinRegistro && (
              <p className="text-xs text-red-600 bg-red-50 rounded px-2 py-1 whitespace-pre-line">
                {errorSinRegistro}
              </p>
            )}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={marcarSinRegistroMutation.isPending}>
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={async (e) => {
                e.preventDefault()
                setErrorSinRegistro(null)
                try {
                  await marcarSinRegistroMutation.mutateAsync({
                    elementoTareaId: tarea.id,
                    observacion: observacionSinRegistro.trim() || null,
                  })
                  setMarcarSinRegistroOpen(false)
                } catch (err) {
                  setErrorSinRegistro((err as Error).message ?? "No se pudo marcar la tarea.")
                }
              }}
              disabled={marcarSinRegistroMutation.isPending}
            >
              {marcarSinRegistroMutation.isPending ? "Marcando..." : "Marcar completada"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

// ─── Menu builder ────────────────────────────────────────────────────────────

type LucideIcon = ComponentType<{ className?: string }>
export type MenuItem =
  | { kind: "separator" }
  /**
   * Título de un grupo de ítems. Lo usa el menú de tareas para separar
   * "Completamiento digital" de "Completamiento físico" — el operador tiene que
   * entender, antes de elegir, cuál de los dos caminos está arrancando.
   * Un título sin ítems abajo se descarta (ver `limpiarTitulosHuerfanos`).
   */
  | { kind: "label"; label: string }
  | {
      kind: "item"
      label: string
      icon: LucideIcon
      onSelect: () => void
      disabled?: boolean
      variant?: "default" | "destructive"
    }

/**
 * Descarta los títulos que quedaron sin ningún ítem debajo. Pasa cuando un filtro
 * posterior (hoy: el de solo-lectura) se come todo el grupo: el título solo,
 * colgado arriba de un separador, promete acciones que no están.
 */
function limpiarTitulosHuerfanos(lista: MenuItem[]): MenuItem[] {
  return lista.filter((it, i) => it.kind !== "label" || lista[i + 1]?.kind === "item")
}

/**
 * Deja un solo separador entre bloques y ninguno en los extremos. Los bloques se
 * arman con `if (items.length > 0) push(separator)` cada uno por su cuenta, así
 * que dos bloques seguidos pueden dejar dos líneas pegadas.
 */
export function limpiarSeparadores(lista: MenuItem[]): MenuItem[] {
  const out: MenuItem[] = []
  for (const it of lista) {
    if (it.kind === "separator") {
      if (out.length === 0) continue
      if (out[out.length - 1].kind === "separator") continue
    }
    out.push(it)
  }
  while (out.length > 0 && out[out.length - 1].kind === "separator") out.pop()
  return out
}

/** Un bloque del menú ya listo para renderear. */
export type MenuBloque =
  | { kind: "separator" }
  | { kind: "item"; item: Extract<MenuItem, { kind: "item" }> }
  | { kind: "grupo"; titulo: string; items: Array<Extract<MenuItem, { kind: "item" }>> }

/**
 * Convierte la lista plana en bloques: cada título se lleva los ítems que lo
 * siguen hasta el próximo separador.
 *
 * Hace falta porque `DropdownMenuLabel` envuelve `Menu.GroupLabel` de base-ui, que
 * TIRA si no está dentro de un `Menu.Group` ("MenuGroupRootContext is missing").
 * O sea que el título no se puede renderear suelto en el medio de la lista: el
 * grupo tiene que existir de verdad, y de paso el lector de pantalla asocia el
 * título con sus ítems.
 */
export function agruparMenuItems(items: MenuItem[]): MenuBloque[] {
  const bloques: MenuBloque[] = []
  for (const it of items) {
    if (it.kind === "label") {
      bloques.push({ kind: "grupo", titulo: it.label, items: [] })
      continue
    }
    const ultimo = bloques[bloques.length - 1]
    if (it.kind === "item" && ultimo?.kind === "grupo") {
      ultimo.items.push(it)
      continue
    }
    bloques.push(it.kind === "item" ? { kind: "item", item: it } : { kind: "separator" })
  }
  return bloques
}

/**
 * Etiqueta del reinicio cuando lo que se descarta es un registro cerrado con las firmas
 * del papel. Vive en una constante porque el menú la usa dos veces: para el ítem y para
 * la lista de acciones que se deshabilitan en modo lectura.
 */
export const LABEL_BORRAR_CARGA = "Eliminar registro cargado"

export function buildTareaMenuItems({
  tarea,
  onIniciar,
  onAbrirFormulario,
  onCargarPdf,
  onAdjuntarArchivo,
  onRequestReiniciar,
  onRequestRehacer,
  onAbrirDependencias,
  onMarcarSinRegistro,
  isIniciando,
  isReiniciando,
  puedeRehacer,
  showFirmas,
  onToggleFirmas,
  permitirFisico,
  permitirDigital,
  puedeAdjuntar,
  adjuntandoPending,
  onDescargarProcedimiento,
  descargandoProcedimientoPending,
  permitirDescargarProcedimientos,
  permitirAvanceSinRegistro,
  planillaImprimeDatosCargados,
  canWrite,
}: {
  tarea: ElementoTarea
  onIniciar: (t: ElementoTarea) => void
  onAbrirFormulario: (t: ElementoTarea) => void
  onCargarPdf: (t: ElementoTarea) => void
  onAdjuntarArchivo: () => void
  onDescargarProcedimiento: () => void
  onRequestReiniciar: () => void
  /** Abre el diálogo de retrabajo. Sin esto, el ítem no se ofrece. */
  onRequestRehacer?: () => void
  onAbrirDependencias: () => void
  onMarcarSinRegistro: () => void
  isIniciando: boolean
  isReiniciando: boolean
  /**
   * Si el usuario puede rehacer una tarea firmada. Es Admin: la acción deshace de
   * hecho un trabajo dado por terminado y hace retroceder el avance. El backend lo
   * exige igual — esto sólo evita ofrecer un botón que va a dar 403.
   */
  puedeRehacer?: boolean
  showFirmas: boolean
  onToggleFirmas: () => void
  permitirFisico: boolean
  permitirDigital: boolean
  puedeAdjuntar: boolean
  adjuntandoPending: boolean
  descargandoProcedimientoPending: boolean
  permitirDescargarProcedimientos: boolean
  permitirAvanceSinRegistro: boolean
  planillaImprimeDatosCargados: boolean
  canWrite: boolean
}): MenuItem[] {
  const items: MenuItem[] = []
  const tieneFirmas = !!tarea.registroId && tarea.firmasTotal > 0
  const cargarRegistroLabel = "Cargar registro"

  if (tarea.registroId && tarea.esFisico) {
    items.push({
      kind: "item",
      label: "Ver registro / adjuntos",
      icon: FileText,
      onSelect: () => onAbrirFormulario(tarea),
    })
  }

  // Las acciones de completamiento se agrupan por camino en vez de salir
  // intercaladas: cuando el proyecto habilita los dos, el menú es una elección
  // entre dos flujos distintos (cargar un PDF firmado NO es lo mismo que llenar
  // el formulario) y el título es lo que la hace explícita. Las acciones que no
  // pertenecen a ningún camino —"Marcar completada sin registro"— van en
  // `sueltos`, después de los grupos.
  const digitales: MenuItem[] = []
  const fisicos: MenuItem[] = []
  const sueltos: MenuItem[] = []
  const descargarRegistroPdf: MenuItem = {
    kind: "item",
    label: "Descargar registro PDF",
    icon: FileDown,
    onSelect: () => triggerDownload(`/api/registros/${tarea.registroId}/pdf`),
  }

  /**
   * La planilla en blanco ABRE el grupo físico, antes de "Cargar registro", porque
   * es el primer paso real del flujo en papel: se baja, se completa a mano y se
   * vuelve a subir. El menú queda en el orden en que se hacen las cosas.
   *
   * Y deja de tener sentido cuando el trabajo ya está hecho: se oculta en COMPLETADO
   * (3), APROBADO (4) y FIRMADO (7). En RECHAZADO (5) vuelve a aparecer, porque esa
   * tarea se rehace y puede volver a hacerse en papel.
   *
   * Esto no habilita títulos nuevos: en todos los estados donde la planilla aparece,
   * el grupo físico ya tenía "Cargar registro" bajo la misma condición
   * (`planillaId && permitirFisico`), así que `hayTitulos` no cambia de valor.
   */
  const tareaTerminada = tarea.estado === 3 || tarea.estado === 4 || tarea.estado === 7
  if (tarea.planillaId && permitirFisico && !tareaTerminada) {
    // Descarga de verdad, sin `/preview`: esa es la ruta que manda
    // Content-Disposition attachment. La de preview abría el PDF inline en otra
    // pestaña, que es un paso de más cuando lo que sigue es imprimirlo.
    //
    // La etiqueta avisa cuándo el papel va a salir con lo cargado en digital, así el
    // operario sabe qué va a tener en la mano antes de mandarlo a la impresora. Se
    // anuncia sólo con la tarea EN PROCESO (2), que es donde hay un borrador del que
    // sacar valores: en PENDIENTE el papel sale en blanco aunque el flag esté prendido.
    // Si el borrador existe pero está vacío, el PDF igual sale vacío — eso no se puede
    // saber sin pedirlo, y prometer de menos es mejor que prometer de más.
    const planillaConDatos = planillaImprimeDatosCargados && tarea.estado === 2
    fisicos.push({
      kind: "item",
      label: planillaConDatos ? "Descargar planilla con lo cargado" : "Descargar planilla PDF",
      icon: FileDown,
      onSelect: () => triggerDownload(`/api/planillas/${tarea.planillaId}/pdf/blanco/${tarea.id}`),
    })
  }

  switch (tarea.estado) {
    case 1: // PENDIENTE
      if (permitirDigital) {
        digitales.push({
          kind: "item",
          label: "Iniciar tarea",
          icon: Play,
          onSelect: () => onIniciar(tarea),
          disabled: isIniciando,
        })
      }
      if (tarea.planillaId && permitirFisico) {
        fisicos.push({
          kind: "item",
          label: cargarRegistroLabel,
          icon: Upload,
          onSelect: () => onCargarPdf(tarea),
          disabled: isIniciando,
        })
      }
      // "Marcar completada sin registro" — solo desde PENDIENTE. Salta el carga
      // digital/física; las firmas del proyecto siguen aplicando.
      if (permitirAvanceSinRegistro) {
        sueltos.push({
          kind: "item",
          label: "Marcar completada sin registro",
          icon: ClipboardCheck,
          onSelect: onMarcarSinRegistro,
          disabled: isIniciando,
        })
      }
      break
    case 2: // EN_PROCESO
      if (tarea.registroId) {
        if (tarea.esFisico) {
          fisicos.push(descargarRegistroPdf)
        } else if (permitirDigital) {
          digitales.push({ kind: "item", label: "Completar formulario", icon: FileText, onSelect: () => onAbrirFormulario(tarea) })
        }
        if (tarea.planillaId && permitirFisico) {
          fisicos.push({ kind: "item", label: cargarRegistroLabel, icon: Upload, onSelect: () => onCargarPdf(tarea) })
        }
      }
      break
    case 3: // COMPLETADO
      if (tarea.registroId) {
        if (tarea.esFisico) fisicos.push(descargarRegistroPdf)
        else digitales.push({ kind: "item", label: "Ver y firmar", icon: FileText, onSelect: () => onAbrirFormulario(tarea) })
      }
      break
    case 4:
    case 7:
      if (tarea.registroId) {
        if (tarea.esFisico) fisicos.push(descargarRegistroPdf)
        else digitales.push({ kind: "item", label: "Ver registro", icon: FileText, onSelect: () => onAbrirFormulario(tarea) })
      }
      break
    case 5:
      if (tarea.registroId) {
        if (tarea.esFisico) {
          fisicos.push(descargarRegistroPdf)
        } else if (permitirDigital) {
          digitales.push({ kind: "item", label: "Revisar y re-completar", icon: FileText, onSelect: () => onAbrirFormulario(tarea), variant: "destructive" })
        }
        if (tarea.planillaId && permitirFisico) {
          fisicos.push({ kind: "item", label: cargarRegistroLabel, icon: Upload, onSelect: () => onCargarPdf(tarea), variant: "destructive" })
        }
      }
      break
  }

  // El PDF del registro digital ya completado. Va en el grupo digital, y nunca
  // coexiste con el "Descargar registro PDF" del físico (`esFisico` decide uno
  // de los dos), así que no hay dos ítems con la misma etiqueta.
  const puedeDescargarPdfDigital =
    !tarea.esFisico &&
    !!tarea.registroId &&
    (tarea.estado === 3 || tarea.estado === 5 || tarea.estado === 7)
  if (puedeDescargarPdfDigital) digitales.push(descargarRegistroPdf)

  // Los títulos solo cuando hay realmente una elección que explicar: los dos
  // caminos habilitados en el proyecto Y los dos con acciones en este estado.
  // Con un solo camino disponible, el título no distingue nada y es ruido.
  const hayTitulos = permitirDigital && permitirFisico && digitales.length > 0 && fisicos.length > 0
  if (hayTitulos) {
    if (items.length > 0) items.push({ kind: "separator" })
    items.push({ kind: "label", label: "Completamiento digital" }, ...digitales)
    items.push({ kind: "separator" })
    items.push({ kind: "label", label: "Completamiento físico" }, ...fisicos)
    // Cierra el último grupo: sin este separador, los ítems que vienen después
    // (adjuntar, adjuntos, procedimiento, firmas) caerían adentro del grupo
    // "físico" al agrupar.
    items.push({ kind: "separator" })
  } else {
    items.push(...digitales, ...fisicos)
  }
  items.push(...sueltos)

  if (puedeAdjuntar) {
    items.push({
      kind: "item",
      label: "Adjuntar archivo",
      icon: Paperclip,
      onSelect: onAdjuntarArchivo,
      disabled: adjuntandoPending,
    })
  }

  // Descarga de los adjuntos en ZIP, con el formato original de cada archivo.
  // Existe con la funcionalidad "Adjuntos dentro del PDF del registro" prendida o
  // apagada: el PDF sólo puede incorporar lo que se convierte en páginas, y un
  // Excel o un Word sirven de poco impresos. Es lectura, así que también la ve
  // el usuario de solo lectura.
  const adjuntosTotal = tarea.adjuntosTotal ?? 0
  if (adjuntosTotal > 0 && tarea.registroId) {
    items.push({
      kind: "item",
      label: `Descargar adjuntos (${adjuntosTotal})`,
      icon: Download,
      onSelect: () => triggerDownload(`/api/registros/${tarea.registroId}/adjuntos/zip`),
    })
  }

  // El procedimiento queda afuera de los grupos a propósito: es documentación de
  // referencia que sirve igual para los dos caminos y después de terminada la
  // tarea, al revés de la planilla en blanco.
  const puedeDescargarProcedimiento =
    permitirDescargarProcedimientos
    && !!tarea.procedimientoId
    && tarea.procedimientoTieneArchivo
  if (puedeDescargarProcedimiento) {
    if (items.length > 0) items.push({ kind: "separator" })
    items.push({
      kind: "item",
      label: "Ver procedimiento",
      icon: BookOpen,
      onSelect: onDescargarProcedimiento,
      disabled: descargandoProcedimientoPending,
    })
  }

  if (tieneFirmas) {
    if (items.length > 0) items.push({ kind: "separator" })
    items.push({
      kind: "item",
      label: showFirmas ? "Ocultar firmas" : "Ver firmas",
      icon: PenLine,
      onSelect: onToggleFirmas,
    })
  }

  if (items.length > 0) items.push({ kind: "separator" })
  items.push({
    kind: "item",
    label: "Dependencias",
    icon: Link2,
    onSelect: onAbrirDependencias,
  })

  // 4 = APROBADO, el registro cerrado con las firmas puestas en el papel. Entra por el
  // mismo camino que el reinicio normal, pero sólo si el backend dice que este usuario
  // puede (Admin, o el que subió el escaneo dentro de las últimas 24 h) y con otro
  // nombre: "reiniciar" no describe lo que pasa cuando lo que se descarta es un registro
  // que alguien ya firmó en papel.
  const puedeBorrarCargaEnPapel = tarea.estado === 4 && !!tarea.puedeEliminarCargaFisica
  const puedeReiniciar =
    tarea.estado === 2 || tarea.estado === 3 || tarea.estado === 5 || puedeBorrarCargaEnPapel
  if (puedeReiniciar) {
    if (items.length > 0) items.push({ kind: "separator" })
    items.push({
      kind: "item",
      label: puedeBorrarCargaEnPapel ? LABEL_BORRAR_CARGA : "Reiniciar tarea",
      icon: RotateCcw,
      onSelect: onRequestReiniciar,
      disabled: isReiniciando,
      variant: "destructive",
    })
  }

  // Rehacer: el único camino de vuelta para una tarea firmada. No comparte el
  // bloque con Reiniciar porque son cosas distintas — reiniciar descarta el
  // registro, rehacer lo conserva y crea una ejecución nueva — y porque los
  // estados en los que aplican no se solapan: 4 = APROBADO (firmado en papel),
  // 7 = FIRMADO (firma electrónica).
  const puedeRehacerse = tarea.estado === 4 || tarea.estado === 7
  if (puedeRehacerse && onRequestRehacer) {
    if (items.length > 0) items.push({ kind: "separator" })
    items.push(
      puedeRehacer
        ? {
            kind: "item",
            label: "Rehacer tarea",
            icon: RefreshCw,
            onSelect: onRequestRehacer,
          }
        // Sin rol: el ítem se muestra deshabilitado en vez de desaparecer.
        // Oculto no había forma de saber si la acción no aplica a este estado o
        // si falta permiso, y la diferencia costó una sesión de diagnóstico.
        : {
            kind: "item",
            label: "Rehacer tarea (requiere Admin)",
            icon: RefreshCw,
            onSelect: () => {},
            disabled: true,
          }
    )
  }

  if (!canWrite) {
    const escrituraPura = new Set([
      "Iniciar tarea",
      "Cargar registro",
      "Cargar registro firmado",
      "Adjuntar archivo",
      "Reiniciar tarea",
      LABEL_BORRAR_CARGA,
      "Rehacer tarea",
      "Rehacer tarea (requiere Admin)",
      "Marcar completada sin registro",
    ])
    const renombrar: Record<string, string> = {
      "Completar formulario": "Ver formulario",
      "Ver y firmar": "Ver registro",
      "Revisar y re-completar": "Ver registro",
    }
    const out = limpiarTitulosHuerfanos(
      items
        .filter(item => item.kind === "separator" || !escrituraPura.has(item.label))
        .map(item => {
          if (item.kind !== "item") return item
          const nuevo = renombrar[item.label]
          return nuevo ? { ...item, label: nuevo, variant: "default" as const } : item
        })
    )
    return limpiarSeparadores(out)
  }

  return limpiarSeparadores(items)
}

function triggerDownload(url: string) {
  const a = document.createElement("a")
  a.href = url
  a.target = "_blank"
  a.rel = "noreferrer"
  a.download = ""
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
}

// ─── Sub-componentes visuales ────────────────────────────────────────────────

function TareaMeta({ tarea }: { tarea: ElementoTarea }) {
  const fecha = fechaRelevante(tarea)
  // Mismo formato que el resumen de la grilla de coordinación —primero y "+N"—,
  // escrito acá y no importado de ahí: esa versión muestra "Sin asignar" cuando no
  // hay nadie y en esta línea de metadatos el campo simplemente no aparece.
  const nombresAsignados = (tarea.asignados ?? []).map((a) => a.nombre ?? "—")
  const mostrarAsignado = nombresAsignados.length > 0 && tarea.estado !== 4
  const mostrarOrigenBadge = fecha?.label === "Planif." && tarea.fechaPlanificada
  return (
    <div className="flex items-center gap-4 text-xs text-gray-500 flex-wrap">
      {mostrarAsignado && (
        <span title={nombresAsignados.join("\n")}>
          {nombresAsignados.length > 1 ? "Asignados" : "Asignado"}:{" "}
          <span className="font-medium text-gray-700">{nombresAsignados[0]}</span>
          {nombresAsignados.length > 1 && (
            <span className="ml-1 rounded bg-gray-100 px-1 font-medium text-gray-600">
              +{nombresAsignados.length - 1}
            </span>
          )}
        </span>
      )}
      {fecha && (
        <span className="inline-flex items-center gap-1.5">
          {fecha.label}: <span className="font-medium text-gray-700">{formatFecha(fecha.value)}</span>
          {mostrarOrigenBadge && (
            tarea.fechaPlanificadaOrigen === 1 ? (
              <span className="px-1.5 py-0.5 text-[10px] bg-gray-100 text-gray-600 rounded font-medium" title="Fecha asignada por el generador automático.">
                Generada
              </span>
            ) : (
              <span className="px-1.5 py-0.5 text-[10px] bg-blue-50 text-blue-700 rounded font-medium" title="Fecha cargada manualmente.">
                Manual
              </span>
            )
          )}
        </span>
      )}
      {tarea.horasEstimadas != null && (
        <span>Hs. est.: <span className="font-medium text-gray-700">{tarea.horasEstimadas}</span></span>
      )}
    </div>
  )
}

function fechaRelevante(t: ElementoTarea): { label: string; value: string } | null {
  if (t.estado === 1 && t.fechaPlanificada) return { label: "Planif.", value: t.fechaPlanificada }
  if (t.estado === 2 && t.fechaInicio)      return { label: "Inicio",  value: t.fechaInicio }
  if (t.fechaFinalizacion)                  return { label: "Fin",     value: t.fechaFinalizacion }
  if (t.fechaInicio)                        return { label: "Inicio",  value: t.fechaInicio }
  if (t.fechaPlanificada)                   return { label: "Planif.", value: t.fechaPlanificada }
  return null
}

const ESTADO_ICONS: Record<number, React.ReactNode> = {
  1: <Clock className="h-3.5 w-3.5" />,
  2: <Loader2 className="h-3.5 w-3.5" />,
  3: <CheckCircle2 className="h-3.5 w-3.5" />,
  4: <CheckCircle2 className="h-3.5 w-3.5" />,
  5: <XCircle className="h-3.5 w-3.5" />,
  6: <Ban className="h-3.5 w-3.5" />,
  7: <CheckCircle2 className="h-3.5 w-3.5" />,
}

const ESTADO_STYLES: Record<number, string> = {
  1: "bg-gray-100 text-gray-700",
  2: "bg-blue-100 text-blue-700",
  3: "bg-yellow-100 text-yellow-700",
  4: "bg-teal-100 text-teal-700",
  5: "bg-red-100 text-red-700",
  6: "bg-gray-50 text-gray-400",
  7: "bg-emerald-100 text-emerald-700",
}

export function EstadoBadge({ tarea }: { tarea: ElementoTarea }) {
  const { estado } = tarea
  const estadoTexto = ESTADO_ELEMENTO_TAREA[estado as keyof typeof ESTADO_ELEMENTO_TAREA] ?? tarea.estadoTexto

  if (estado === 3 && tarea.firmasTotal > 0) {
    if (tarea.usuarioPuedeFirmar) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap bg-amber-100 text-amber-800">
          <Clock className="h-3.5 w-3.5" />
          Esperando tu firma
        </span>
      )
    }
    if (tarea.usuarioYaFirmo) {
      return (
        <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap bg-blue-100 text-blue-700">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Esperando otras firmas
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap bg-yellow-100 text-yellow-700">
        <Clock className="h-3.5 w-3.5" />
        Pendiente de firmas
      </span>
    )
  }

  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${ESTADO_STYLES[estado] ?? "bg-gray-100 text-gray-700"}`}>
      {ESTADO_ICONS[estado]}
      {estadoTexto}
    </span>
  )
}

function formatFecha(iso: string) {
  return new Date(iso).toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" })
}
