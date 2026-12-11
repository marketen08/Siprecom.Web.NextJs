"use client"

import { useRef, useEffect, useState, Suspense } from "react"
import Link from "next/link"
import {
  Save, Plus, Trash2, ChevronUp, ChevronDown,
  Loader2, CheckCircle2, Settings, ShieldCheck, PenLine, X, AlertTriangle, RefreshCw,
  Users, CalendarRange, Box, ClipboardCheck, CopyPlus,
} from "lucide-react"
import { useQueryClient } from "@tanstack/react-query"

import { useBreadcrumb } from "@/components/breadcrumb-context"
import { useGetProyecto } from "@/features/proyectos/api/use-get-proyecto"
import { useGetUsuariosGrupos } from "@/features/usuarios-grupos/api/use-usuarios-grupos"
import { useAsignarCalidadSeguimiento } from "@/features/no-conformidades/api/use-calidad-seguimiento"
import { useUpdateProyecto } from "@/features/proyectos/api/use-update-proyecto"
import { CambiarEstadoProyecto } from "./cambiar-estado-proyecto"
import { useUpdateProyectoFlag } from "@/features/proyectos/api/use-update-proyecto-flag"
import { useUpdateProyectoNivelMc } from "@/features/proyectos/api/use-update-proyecto-nivel-mc"
import {
  useGetColeccionesDisponiblesProyecto,
  useSetProyectoPlanillasGrupos,
} from "@/features/proyectos/api/use-proyecto-planillas-grupos"
import { useAsignarEquipoProyecto, useGetEquipos } from "@/features/equipos/api/use-equipos"
import {
  FUNCIONALIDAD,
  useFuncionalidadPlataforma,
} from "@/features/funcionalidades/api/use-funcionalidades-plataforma"
import { useMeetsRole } from "@/lib/use-roles"
import {
  useUploadProyectoLogoHeader,
  useDeleteProyectoLogoHeader,
  useProyectoLogoHeaderSas,
} from "@/features/proyectos/api/use-proyecto-logo-header"
import { useGetNivelesSelect } from "@/features/niveles/api/use-get-niveles-select"
import {
  useGetFuncionalidadesProyecto,
  useSetFuncionalidadProyecto,
} from "@/features/proyectos/api/use-funcionalidades-proyecto"
import {
  useGetFirmasConfig,
  firmasConfigQueryOptions,
} from "@/features/proyectos/api/use-get-firmas-config"
import { useGetMisProyectos } from "@/features/auth/api/use-get-mis-proyectos"
import { useSaveFirmasConfig } from "@/features/proyectos/api/use-save-firmas-config"
import { useGetFirmasPendientes } from "@/features/proyectos/api/use-get-firmas-pendientes"
import { useSincronizarFirmasProyecto } from "@/features/proyectos/api/use-sincronizar-firmas-proyecto"
import { useGetUsuariosRoles } from "@/features/proyectos/api/use-get-usuarios-roles"
import { useAsignarUsuarioRol } from "@/features/proyectos/api/use-asignar-usuario-rol"
import { useAsignarRolDesdeGrupo } from "@/features/proyectos/api/use-asignar-rol-desde-grupo"
import { useDeleteUsuarioRol } from "@/features/proyectos/api/use-delete-usuario-rol"
import { useGetFechaEstimadaFin } from "@/features/proyectos/api/use-fecha-estimada-fin"
import { ProyectoForm } from "@/features/proyectos/components/proyecto-form"
import { TabUsuariosProyecto } from "@/features/proyectos/components/tab-usuarios-proyecto"
import { SeccionesFuncionalidades } from "@/features/funcionalidades/components/secciones-funcionalidades"
import { TIPO_FIRMA_CONFIG, TIPO_FIRMA_CONFIG_LABEL, type FirmaConfigItem, type Proyecto } from "@/features/proyectos/types"
import type { ProyectoFormValues } from "@/features/proyectos/schema"
import { useGetUsuarios } from "@/features/usuarios/api/use-get-usuarios"
import { PendientesAutorizacionSection } from "@/features/pendientes-autorizacion/components/pendientes-autorizacion-section"

import { Button } from "@/components/ui/button"
import { ConfirmActionDialog } from "@/components/ui/confirm-action-dialog"
import { Combobox } from "@/components/ui/combobox"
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
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"

// ─── Tabs ─────────────────────────────────────────────────────────────────────

type Tab = "general" | "configuracion" | "usuarios" | "firmas" | "pendientes" | "calidad" | "modelo3d"

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: "general",       label: "Datos generales", icon: <Settings       className="h-4 w-4" /> },
  { id: "configuracion", label: "Configuración",   icon: <ShieldCheck    className="h-4 w-4" /> },
  { id: "usuarios",      label: "Usuarios",        icon: <Users          className="h-4 w-4" /> },
  { id: "firmas",        label: "Firmas",          icon: <PenLine        className="h-4 w-4" /> },
  { id: "pendientes",    label: "Pendientes",      icon: <AlertTriangle  className="h-4 w-4" /> },
  { id: "calidad",       label: "Calidad",         icon: <ClipboardCheck className="h-4 w-4" /> },
  { id: "modelo3d",      label: "Modelo 3D",       icon: <Box            className="h-4 w-4" /> },
]

// ─── Página ───────────────────────────────────────────────────────────────────

/** Contexto desde el que se abre el detalle: determina el breadcrumb y la URL "up". */
export type ProyectoDetalleContexto = "alcance" | "config"

function ProyectoDetailContent({ id, contexto }: { id: string; contexto: ProyectoDetalleContexto }) {
  const [tab, setTab] = useState<Tab>("general")

  const { data: raw, isLoading } = useGetProyecto(id)
  const proyecto = raw?.data

  // Breadcrumb según el contexto de entrada:
  //  - alcance: Alcance → Proyecto (el activo del user) → {nombre}
  //  - config:  Configuración → Proyectos (lista global) → {nombre}
  useBreadcrumb(
    proyecto
      ? contexto === "config"
        ? [
            { label: "Configuración" },
            { label: "Proyectos", href: "/configuracion/proyectos" },
            { label: proyecto.nombre },
          ]
        : [
            { label: "Alcance" },
            { label: "Proyecto", href: "/alcance/proyecto" },
            { label: proyecto.nombre },
          ]
      : null
  )

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground py-10">
        <Loader2 className="h-5 w-5 animate-spin" /> Cargando...
      </div>
    )
  }

  if (!proyecto) {
    return (
      <div className="py-10 text-center text-muted-foreground">
        No se encontró el proyecto.
      </div>
    )
  }

  return (
    // max-w-5xl y no 3xl: con siete tabs la barra pide ~850px y en 3xl (768) caía en
    // scroll horizontal aunque sobrara pantalla. Ensanchar el contenedor no estira los
    // formularios — cada tab se acota por su cuenta (max-w-lg / 2xl / 4xl) — así que lo
    // único que cambia es que los tabs entran.
    <div className="space-y-6 max-w-5xl">

      {/* Tabs — scrollables en horizontal cuando no entran (mobile). overflow-y-hidden
          evita el scroll vertical fantasma: poner overflow-x:auto fuerza overflow-y a
          'auto', y el -mb-px de los botones alcanza para disparar 1px de scroll. */}
      <div className="border-b border-gray-200 overflow-x-auto overflow-y-hidden">
        <nav className="flex gap-0 w-max min-w-full">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 sm:px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
                tab === t.id
                  ? "border-blue-600 text-blue-700"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Contenido */}
      <div>
        {tab === "general"       && <TabGeneral       proyecto={proyecto} />}
        {tab === "configuracion" && <TabConfiguracion proyecto={proyecto} />}
        {tab === "usuarios"      && <TabUsuarios      proyectoId={id} />}
        {tab === "firmas"        && <TabFirmas        proyectoId={id} />}
        {tab === "pendientes"    && <TabPendientes    proyectoId={id} />}
        {tab === "calidad"       && <TabCalidad       proyectoId={id} />}
        {tab === "modelo3d"      && <TabModelo3D      proyecto={proyecto} />}
      </div>
    </div>
  )
}

// ─── Tab General ──────────────────────────────────────────────────────────────

function TabGeneral({ proyecto }: { proyecto: Proyecto }) {
  const update = useUpdateProyecto(proyecto.id)
  const [saved, setSaved] = useState(false)

  async function handleSubmit(values: ProyectoFormValues) {
    // Explícito y no { ...values }: el form arrastra campos que son sólo del alta
    // (clonado, plantillas de PIE) y `estado`, que el PUT no acepta — la transición
    // va por <CambiarEstadoProyecto />.
    await update.mutateAsync({
      nombre: values.nombre,
      clienteId: values.clienteId,
      contratistaId: values.contratistaId,
      observaciones: values.observaciones,
      apsTagProperties: values.apsTagProperties,
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  return (
    <div className="max-w-lg space-y-6">
      {saved && (
        <div className="mb-4 flex items-center gap-2 text-sm text-green-700 bg-green-50 rounded-lg px-3 py-2">
          <CheckCircle2 className="h-4 w-4" /> Cambios guardados correctamente
        </div>
      )}
      <CambiarEstadoProyecto proyecto={proyecto} />
      <ProyectoForm
        defaultValues={proyecto}
        onSubmit={handleSubmit}
        isPending={update.isPending}
        onCancel={() => {}}
        mostrarEstado={false}
      />
      <FechaEstimadaFinSection proyectoId={proyecto.id} />
    </div>
  )
}

// ─── Sección: Fecha estimada de fin ───────────────────────────────────────────

function FechaEstimadaFinSection({ proyectoId }: { proyectoId: string }) {
  const { data, isLoading } = useGetFechaEstimadaFin(proyectoId)
  const resumen = data?.data

  function fmt(iso: string | null): string {
    if (!iso) return "—"
    return new Date(iso).toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" })
  }

  return (
    <div className="rounded-lg border bg-white p-4 space-y-3">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        <CalendarRange className="h-3.5 w-3.5" />
        Fecha estimada de fin
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Calculando...
        </div>
      ) : !resumen || resumen.cantidadFilas === 0 ? (
        <p className="text-sm text-muted-foreground italic">
          Aún no hay planificación cargada. Cargá fechas por nivel en los subsistemas para ver una estimación.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Inicio estimado</p>
              <p className="font-medium">{fmt(resumen.fechaInicioEstimada)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Fin estimado</p>
              <p className="font-medium text-blue-700">{fmt(resumen.fechaFinEstimada)}</p>
            </div>
          </div>

          {resumen.porNivel.length > 0 && (
            <>
              <Separator />
              <div className="space-y-1.5 overflow-x-auto">
                <p className="text-xs font-medium text-gray-700">Por nivel</p>
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-muted-foreground">
                      <th className="text-left font-medium py-1">Nivel</th>
                      <th className="text-left font-medium py-1">Inicio</th>
                      <th className="text-left font-medium py-1">Fin</th>
                      <th className="text-right font-medium py-1">Subsistemas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resumen.porNivel.map((n) => (
                      <tr key={n.nivelId} className="border-t">
                        <td className="py-1.5">{n.nivelNombre}</td>
                        <td className="py-1.5">{fmt(n.fechaInicio)}</td>
                        <td className="py-1.5">{fmt(n.fechaFin)}</td>
                        <td className="py-1.5 text-right">{n.cantidadSubSistemas}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}

// ─── Tab Configuración ────────────────────────────────────────────────────────

const FLAGS: {
  campo: string
  label: string
  descripcion: string
  /** Si está definido, el toggle queda deshabilitado mientras el flag indicado esté en false. */
  dependeDe?: string
}[] = [
  {
    campo: "PermitirRegistroDigital",
    label: "Registro digital",
    descripcion: "Permite completar registros con formularios digitales.",
  },
  {
    campo: "PermitirRegistroFisico",
    label: "Registro físico",
    descripcion: "Permite subir planillas escaneadas en PDF en lugar de completar el formulario digital.",
  },
  // "RegistrosFisicosPreFirmados" eliminado (2026-11). Estuvo deprecado y oculto
  // desde 2026-07 pero seguía vivo en la DB, y desde ahí firmaba todos los slots
  // —Digital incluidos— y salteaba la detección visual del escaneo. El mismo
  // efecto se logra marcando los slots como TipoFirma=Fisica en la configuración
  // de firmas del proyecto.
  {
    campo: "RenderizarFirmasDigitalesEnRecuadro",
    label: "Firma digital en el recuadro del PDF físico",
    descripcion: "Si está activo, las firmas electrónicas de registros físicos se pintan superpuestas en el recuadro de firmas del escaneo (última página), además de aparecer en la página de certificado al final. Requiere 'Registro físico'.",
    dependeDe: "PermitirRegistroFisico",
  },
  // "PermiteAdjuntos" removido del listado de flags editables — los adjuntos son
  // aceptados siempre en cualquier proyecto/planilla. La columna DB y el campo
  // del DTO se preservan por si en el futuro hace falta re-gate, pero hoy no
  // gatean nada y no se muestran en la UI para no confundir al Admin.
  // Nota: PermitirDescargarPlanillas, PermitirDescargarRegistros y PermitirTestFuncional
  // existen en la entidad/DTO pero no gatean ningún comportamiento todavía, así que no se
  // muestran acá. La columna se conserva en la DB por si se reactivan.
  // NivelesSecuenciales, PermitirDescargarProcedimientos y PermitirAvanceSinRegistro
  // migraron a Funcionalidades (se toggean en la sección Funcionalidades del mismo tab,
  // y quedan ocultas si el SuperAdmin las apagó globalmente).
]

const FLAG_KEY_MAP: Record<string, keyof Proyecto> = {
  PermitirRegistroFisico:          "permitirRegistroFisico",
  PermitirRegistroDigital:         "permitirRegistroDigital",
  RenderizarFirmasDigitalesEnRecuadro: "renderizarFirmasDigitalesEnRecuadro",
  PermiteAdjuntos:                 "permiteAdjuntos",
}

function TabConfiguracion({ proyecto }: { proyecto: Proyecto }) {
  const updateFlag = useUpdateProyectoFlag(proyecto.id)
  const [saving, setSaving] = useState<string | null>(null)
  const [localFlags, setLocalFlags] = useState<Record<string, boolean>>(
    () => Object.fromEntries(
      FLAGS.map(f => [f.campo, proyecto[FLAG_KEY_MAP[f.campo]] as boolean])
    )
  )

  async function handleToggle(campo: string, valor: boolean) {
    setSaving(campo)
    setLocalFlags(prev => {
      const next = { ...prev, [campo]: valor }
      // Si desactivamos un flag del que dependen otros, también los apagamos localmente
      // para que el backend (que hace lo mismo) y la UI queden alineados.
      if (!valor) {
        for (const child of FLAGS) {
          if (child.dependeDe === campo) next[child.campo] = false
        }
      }
      return next
    })
    try {
      await updateFlag.mutateAsync({ campo, valor })
    } catch {
      // revert on error
      setLocalFlags(prev => ({ ...prev, [campo]: !valor }))
    } finally {
      setSaving(null)
    }
  }

  return (
    <div className="space-y-6 max-w-lg">
      {/* Sección Operación — modos de trabajo del proyecto. Estos toggles determinan
          "cómo trabaja" este proyecto (físico vs digital, adjuntos, etc). */}
      <section className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Operación</p>
        {FLAGS.map((flag) => {
          const parentOn = flag.dependeDe ? !!localFlags[flag.dependeDe] : true
          const disabled = saving !== null || !parentOn
          return (
            <div
              key={flag.campo}
              className={`flex items-center justify-between gap-4 rounded-lg border bg-white p-4 ${!parentOn ? "opacity-60" : ""}`}
            >
              <div className="space-y-0.5 min-w-0">
                <p className="text-sm font-medium text-gray-900">{flag.label}</p>
                <p className="text-xs text-muted-foreground">{flag.descripcion}</p>
              </div>
              <div className="shrink-0 flex items-center gap-2">
                {saving === flag.campo && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-gray-400" />
                )}
                <Toggle
                  checked={localFlags[flag.campo]}
                  onChange={(v) => handleToggle(flag.campo, v)}
                  disabled={disabled}
                />
              </div>
            </div>
          )
        })}

        <NivelMcSelector proyecto={proyecto} />

        <EquipoDelProyectoCard proyecto={proyecto} />

        <PlanillasGruposHabilitadosCard proyecto={proyecto} />

        <ProyectoLogoHeaderCard proyecto={proyecto} />
      </section>

      {/* Sección Funcionalidades — feature flags del producto. El SuperAdmin puede
          matarlas globalmente; acá el Admin del proyecto activa/desactiva override. */}
      <FuncionalidadesProyecto proyectoId={proyecto.id} />
    </div>
  )
}

// ─── Nivel MC (Mechanical Completion) ─────────────────────────────────────────

const NIVEL_MC_NONE = "__none__"

function NivelMcSelector({ proyecto }: { proyecto: Proyecto }) {
  const { data: nivelesRaw, isLoading } = useGetNivelesSelect()
  const update = useUpdateProyectoNivelMc(proyecto.id)
  const [saving, setSaving] = useState(false)

  const niveles = (nivelesRaw?.data ?? []).slice().sort((a, b) => a.posicion - b.posicion)
  const currentId = proyecto.nivelMcId ?? NIVEL_MC_NONE

  async function handleChange(v: string | null) {
    const nivelMcId = !v || v === NIVEL_MC_NONE ? null : v
    setSaving(true)
    try {
      await update.mutateAsync({ nivelMcId })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="rounded-lg border bg-white p-4 space-y-2">
      <div className="flex items-center gap-2">
        <p className="text-sm font-medium text-gray-900">Nivel para MC (Mechanical Completion)</p>
        {saving && <Loader2 className="h-3.5 w-3.5 animate-spin text-gray-400" />}
      </div>
      <p className="text-xs text-muted-foreground">
        Elegí el Nivel del catálogo que representa "Mechanical Completion" en este proyecto.
        El certificado MC del subsistema se calcula contra las tareas cuyo Nivel coincide.
        Si dejás "Sin configurar", MC queda en "no aplica" en el reporte de certificados.
      </p>
      <Select
        value={currentId}
        onValueChange={handleChange}
        disabled={isLoading || saving}
      >
        <SelectTrigger className="w-full max-w-xs">
          <SelectValue placeholder="Sin configurar">
            {currentId === NIVEL_MC_NONE
              ? "Sin configurar"
              : niveles.find((n) => n.id === currentId)?.nombre ?? proyecto.nivelMcNombre ?? "—"}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NIVEL_MC_NONE}>Sin configurar</SelectItem>
          {niveles.map((n) => (
            <SelectItem key={n.id} value={n.id}>
              {n.nombre}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

// (GrupoVisibilidadDefaultSelector eliminado 2026-09 — el grupo de
// visibilidad separable se reemplazó por Pendiente.AmbitoId.)

// (GrupoResponsableDefaultSelector eliminado 2026-09 — el proyecto ya no
// define un grupo responsable por defecto: el grupo se elige por pendiente,
// acotado a la audiencia del ámbito.)

// ─── Equipo de administración del proyecto ───────────────────────────────────

const EQUIPO_NONE = "__none__"
const SIN_SEGUIMIENTO = "__sin_seguimiento__"

/**
 * De qué equipo de administración toma el proyecto su catálogo de planillas: se le ofrecen
 * las de ese equipo más las globales.
 *
 * Es de AdminGlobal y solo aparece si hay equipos creados. No cambia quién administra el
 * proyecto —eso es la asignación de usuarios— y no desarma lo ya asignado a tareas: acota lo
 * que se puede elegir de acá en adelante.
 */
function EquipoDelProyectoCard({ proyecto }: { proyecto: Proyecto }) {
  const esAdminGlobal = useMeetsRole("AdminGlobal")
  // La estructura de equipos se puede apagar en toda la plataforma: entonces el proyecto
  // no toma su catálogo de ningún equipo y la tarjeta no tiene nada que decidir.
  const hayEquipos = useFuncionalidadPlataforma(FUNCIONALIDAD.equiposAdministracion)
  // GET /equipos es AdminGlobal-only: sin el flag, un Admin abriendo el detalle de
  // proyecto disparaba un 403 por nada (la tarjeta igual no se le muestra).
  const { data: equiposRaw } = useGetEquipos(esAdminGlobal && hayEquipos)
  const update = useAsignarEquipoProyecto(proyecto.id)
  const [error, setError] = useState<string | null>(null)

  const equipos = equiposRaw?.data ?? []
  // Mientras no haya equipos, todas las planillas son globales y esta tarjeta no decide nada.
  if (!esAdminGlobal || !hayEquipos || equipos.length === 0) return null

  const actual = proyecto.equipoId ?? null

  async function cambiar(valor: string | null) {
    setError(null)
    try {
      await update.mutateAsync(!valor || valor === EQUIPO_NONE ? null : valor)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <div className="space-y-2 rounded-lg border bg-white p-4">
      <div>
        <p className="text-sm font-medium text-gray-900">Equipo de administración</p>
        <p className="text-xs text-muted-foreground">
          De qué equipo toma el proyecto su catálogo de planillas. Se le ofrecen las de ese
          equipo más las globales. Sin equipo, manda la configuración de grupos de abajo.
        </p>
      </div>

      <Select value={actual ?? EQUIPO_NONE} onValueChange={cambiar} disabled={update.isPending}>
        <SelectTrigger className="w-full max-w-sm">
          <SelectValue>
            {actual ? (equipos.find((e) => e.id === actual)?.nombre ?? "—") : "Sin equipo"}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={EQUIPO_NONE}>Sin equipo</SelectItem>
          {equipos.map((e) => (
            <SelectItem key={e.id} value={e.id}>{e.nombre}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
}

// ─── Colecciones de planillas habilitadas en el proyecto ─────────────────────────

function PlanillasGruposHabilitadosCard({ proyecto }: { proyecto: Proyecto }) {
  // Apagadas en la plataforma, el proyecto puede usar todo el catálogo: no hay scope
  // que configurar. Lo que esté guardado queda latente hasta reactivarlas.
  const hayColecciones = useFuncionalidadPlataforma(FUNCIONALIDAD.coleccionesPlanillas)

  // Un solo endpoint en vez de "catálogo global + lista de habilitadas": devuelve las que
  // este proyecto PUEDE habilitar (las de su equipo + las globales) y, sobre todo, cuántas
  // planillas le aporta cada una DE VERDAD, cruzando el eje equipo con el eje colección.
  //
  // Antes el chip mostraba sólo el nombre y el conteo del catálogo era global: podía decir
  // "5 planillas" y aportar 0 a este proyecto, sin nada en pantalla que lo explicara.
  const { data: disponiblesRaw, isLoading: loadingColecciones } =
    useGetColeccionesDisponiblesProyecto(hayColecciones ? proyecto.id : null)
  const set = useSetProyectoPlanillasGrupos(proyecto.id)
  const [saving, setSaving] = useState(false)

  if (!hayColecciones) return null

  const colecciones = disponiblesRaw?.data ?? []
  const habilitadas = colecciones.filter((c) => c.habilitada)
  const cantidad = habilitadas.length

  async function toggle(grupoId: string) {
    const next = new Set(colecciones.filter((c) => c.habilitada).map((c) => c.id))
    if (next.has(grupoId)) next.delete(grupoId)
    else next.add(grupoId)
    setSaving(true)
    try {
      await set.mutateAsync(Array.from(next))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="rounded-lg border bg-white p-4 space-y-2">
      <div className="flex items-center gap-2">
        <p className="text-sm font-medium text-gray-900">Colecciones de planillas habilitadas</p>
        {(saving || loadingColecciones) && <Loader2 className="h-3.5 w-3.5 animate-spin text-gray-400" />}
      </div>
      <p className="text-xs text-muted-foreground">
        Al asignar planillas en las tareas del proyecto, solo se ofrecen las planillas
        de estas colecciones + las <strong>planillas sin colección</strong> (comodín). Si no
        marcás ninguna, solo se ofrecen las planillas sin colección.
      </p>
      {loadingColecciones ? (
        <p className="text-xs text-muted-foreground">Cargando colecciones...</p>
      ) : colecciones.length === 0 ? (
        <p className="text-xs text-amber-700">
          No hay colecciones disponibles para este proyecto. Creá una en Configuración →
          Colecciones de planillas.
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {colecciones.map((c) => {
            // El número al lado del nombre es el dato que faltaba: cuántas planillas aporta.
            // Un cero avisa que habilitarla no va a cambiar nada —colección recién creada, o
            // todavía sin planillas cargadas— en vez de dejar al admin probando.
            const vacia = c.planillasQueAporta === 0
            return (
              <button
                key={c.id}
                type="button"
                disabled={saving}
                onClick={() => toggle(c.id)}
                className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                style={
                  c.habilitada
                    ? { backgroundColor: "#dbeafe", color: "#1e40af", borderColor: "#3b82f6" }
                    : { backgroundColor: "white", color: "#6b7280", borderColor: "#e5e7eb" }
                }
                title={
                  (c.descripcion ?? c.nombre)
                  + (vacia
                    ? " — todavía no tiene planillas, así que habilitarla no agrega ninguna."
                    : ` — aporta ${c.planillasQueAporta} planilla(s) a este proyecto.`)
                }
              >
                {c.nombre}
                <span className={vacia ? "tabular-nums opacity-60" : "tabular-nums"}>
                  {c.planillasQueAporta}
                </span>
              </button>
            )
          })}
        </div>
      )}
      <p className="text-[11px] text-muted-foreground pt-1">
        {cantidad === 0
          ? "Sin colecciones habilitadas — solo las planillas sin colección (comodín) están disponibles."
          : `${cantidad} colección(es) habilitada(s), que aportan `
            + `${habilitadas.reduce((n, c) => n + c.planillasQueAporta, 0)} planilla(s).`}
      </p>
    </div>
  )
}

// ─── Logo combinado del proyecto (reemplaza cliente+contratista en el PDF) ───

function ProyectoLogoHeaderCard({ proyecto }: { proyecto: Proyecto }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const uploadMut = useUploadProyectoLogoHeader(proyecto.id)
  const deleteMut = useDeleteProyectoLogoHeader(proyecto.id)
  const tieneLogo = !!proyecto.urlLogoHeader
  const { data: sasUrl, isLoading: sasLoading } = useProyectoLogoHeaderSas(proyecto.id, tieneLogo)
  const [error, setError] = useState<string | null>(null)

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return
    setError(null)
    try {
      await uploadMut.mutateAsync(file)
    } catch (err) {
      setError((err as Error).message ?? "No se pudo subir el logo.")
    }
  }

  async function onDelete() {
    setError(null)
    try {
      await deleteMut.mutateAsync()
    } catch (err) {
      setError((err as Error).message ?? "No se pudo eliminar el logo.")
    }
  }

  const pending = uploadMut.isPending || deleteMut.isPending

  return (
    <div className="rounded-lg border bg-white p-4 space-y-2">
      <div className="flex items-center gap-2">
        <p className="text-sm font-medium text-gray-900">Logo del proyecto para el PDF</p>
        {pending && <Loader2 className="h-3.5 w-3.5 animate-spin text-gray-400" />}
      </div>
      <p className="text-xs text-muted-foreground">
        Cuando está configurado, reemplaza al par cliente + contratista en el
        header del PDF de planillas. Sin logo, el PDF usa el layout default.
        PNG / JPG / SVG, máx. 2 MB.
      </p>

      <div className="flex items-center gap-3 pt-1">
        <div className="w-32 h-16 rounded-md border bg-gray-50 flex items-center justify-center overflow-hidden shrink-0">
          {tieneLogo ? (
            sasLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
            ) : sasUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={sasUrl} alt="Logo del proyecto" className="max-w-full max-h-full object-contain" />
            ) : (
              <span className="text-[10px] text-muted-foreground">Sin preview</span>
            )
          ) : (
            <span className="text-[10px] text-muted-foreground">Sin logo</span>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/svg+xml"
            className="hidden"
            onChange={onFile}
          />
          <Button
            size="sm"
            variant="outline"
            className="gap-2"
            disabled={pending}
            onClick={() => inputRef.current?.click()}
          >
            <PenLine className="h-3.5 w-3.5" />
            {tieneLogo ? "Cambiar" : "Subir logo"}
          </Button>
          {tieneLogo && (
            <Button
              size="sm"
              variant="ghost"
              className="gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
              disabled={pending}
              onClick={onDelete}
            >
              <Trash2 className="h-3.5 w-3.5" /> Quitar
            </Button>
          )}
        </div>
      </div>

      {error && (
        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-2 py-1 mt-2">
          {error}
        </p>
      )}
    </div>
  )
}

// ─── Funcionalidades (feature flags por proyecto) ─────────────────────────────

function FuncionalidadesProyecto({ proyectoId }: { proyectoId: string }) {
  const { data, isLoading } = useGetFuncionalidadesProyecto(proyectoId)
  const setFuncionalidad = useSetFuncionalidadProyecto(proyectoId)
  const [saving, setSaving] = useState<string | null>(null)

  async function handleToggle(clave: string, habilitada: boolean) {
    setSaving(clave)
    try {
      await setFuncionalidad.mutateAsync({ clave, habilitada })
    } finally {
      setSaving(null)
    }
  }

  // Dos filtros antes de mostrar:
  //
  // - Las que el SuperAdmin apagó globalmente: para este proyecto no existen — no se
  //   pueden activar ni tienen efecto.
  // - Las que sólo se controlan a nivel global (métodos de login, algunas de firmas):
  //   antes se listaban deshabilitadas con una leyenda. No son accionables desde acá,
  //   y los logins ni siquiera son del proyecto sino de la instalación entera. Eran un
  //   cuarto de la pantalla sin nada que hacer en ellas.
  const visibles = data?.filter((f) => f.habilitadaGlobal && f.permiteOverrideProyecto) ?? []

  if (isLoading || visibles.length === 0) return null

  return (
    <section className="space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Funcionalidades</p>
      <SeccionesFuncionalidades
        items={visibles}
        // Para las visibles, efectiva == override del proyecto: el global ya está en
        // true por el filtro de arriba.
        estaActiva={(f) => f.efectiva}
        storageKey="siprecom:funcionalidades-proyecto:abiertas"
        renderFila={(f) => (
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-medium text-gray-900">{f.nombre}</p>
              <p className="text-xs text-muted-foreground">{f.descripcion}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {saving === f.clave && <Loader2 className="h-3.5 w-3.5 animate-spin text-gray-400" />}
              <Toggle
                checked={f.habilitadaProyecto}
                onChange={(v) => handleToggle(f.clave, v)}
                disabled={saving !== null}
              />
            </div>
          </div>
        )}
      />
    </section>
  )
}

// ─── Tab Usuarios ──────────────────────────────────────────────────────────────
// Split-panel con asignados + disponibles filtrables por empresa y grupo.
// Lógica en features/proyectos/components/tab-usuarios-proyecto.

function TabUsuarios({ proyectoId }: { proyectoId: string }) {
  return <TabUsuariosProyecto proyectoId={proyectoId} />
}


// ─── Tab Firmas ───────────────────────────────────────────────────────────────

/**
 * Trae los slots de firma de otro proyecto y los carga en el formulario.
 *
 * Deliberadamente NO guarda: el POST de firmas-config es un reemplazo total y no
 * hay undo, así que dejamos los slots en el estado local para que el usuario los
 * revise y confirme con "Guardar configuración". Si se equivocó de proyecto,
 * alcanza con salir del tab.
 *
 * Trae los slots, no las asignaciones de usuarios a esos roles (viven en
 * ProyectoUsuarioRol, que es otra cosa — ver la sección de abajo del tab).
 */
function TraerFirmasDeProyectoDialog({
  proyectoIdActual,
  haySlotsCargados,
  onTraer,
}: {
  proyectoIdActual: string
  haySlotsCargados: boolean
  onTraer: (slots: FirmaConfigItem[]) => void
}) {
  const queryClient = useQueryClient()
  // mis-proyectos y NO la lista general: la lectura de ProyectoFirmaConfig está
  // filtrada por RecursosProyectos (query filter de tenancy, sin bypass para
  // SuperAdmin). La lista general sí bypasea para SuperAdmin/AdminGlobal, así que
  // les ofrecería proyectos de los que no puede traer nada y el diálogo diría
  // "no tiene firmas configuradas" cuando en realidad no hay acceso. Acá el combo
  // ofrece exactamente lo que se puede leer.
  const { data: misProyectos, isLoading: loadingProyectos } = useGetMisProyectos()
  const [open, setOpen] = useState(false)
  const [origenId, setOrigenId] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const opciones = (misProyectos ?? [])
    .filter(p => p.id !== proyectoIdActual)
    .map(p => ({ value: p.id, label: p.nombre }))

  function handleOpenChange(next: boolean) {
    if (pending && !next) return
    setOpen(next)
    if (next) {
      setOrigenId("")
      setError(null)
    }
  }

  async function handleConfirm() {
    if (!origenId) return
    setPending(true)
    setError(null)
    try {
      const resp = await queryClient.fetchQuery(firmasConfigQueryOptions(origenId))
      const slots = resp.data ?? []
      if (slots.length === 0) {
        setError("Ese proyecto no tiene firmas configuradas. Elegí otro.")
        return
      }
      onTraer(slots.map((s, i) => ({ ...s, id: undefined, orden: i + 1 })))
      setOpen(false)
    } catch (err) {
      setError((err as Error)?.message ?? "No se pudo traer la configuración.")
    } finally {
      setPending(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-1.5"
        onClick={() => handleOpenChange(true)}
      >
        <CopyPlus className="h-4 w-4" /> Traer de otro proyecto
      </Button>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Traer firmas de otro proyecto</AlertDialogTitle>
          <AlertDialogDescription>
            Copia los roles de firma del proyecto que elijas.{" "}
            {haySlotsCargados
              ? "Reemplaza los roles que tenés cargados acá."
              : "Los vas a poder revisar antes de guardar."}{" "}
            No copia los usuarios asignados a cada rol.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-1.5">
          <label className="text-sm font-medium">Proyecto origen</label>
          <Combobox
            options={opciones}
            value={origenId}
            onChange={setOrigenId}
            placeholder={loadingProyectos ? "Cargando proyectos..." : "Elegí un proyecto"}
            searchPlaceholder="Buscar proyecto..."
            emptyMessage="Sin proyectos"
            disabled={pending || loadingProyectos}
          />
          {!loadingProyectos && opciones.length === 0 && (
            <p className="text-xs text-muted-foreground">
              No tenés acceso a ningún otro proyecto desde el cual traer firmas.
            </p>
          )}
        </div>

        {error && (
          <p className="text-sm text-destructive bg-destructive/10 border border-destructive/30 rounded-md px-3 py-2">
            {error}
          </p>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirm} disabled={pending || !origenId}>
            {pending ? "Trayendo..." : "Traer firmas"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function TabFirmas({ proyectoId }: { proyectoId: string }) {
  const { data: raw, isLoading } = useGetFirmasConfig(proyectoId)
  // La casilla de firma en lote sólo aparece si la funcionalidad está efectiva en
  // el proyecto. Apagada, el permiso por rol no gobierna nada y mostrarlo sería
  // ofrecer algo que no hace nada (mismo criterio que el override por tarea).
  const { data: proyectoDetalle } = useGetProyecto(proyectoId)
  const loteActivo =
    proyectoDetalle?.data?.funcionalidadesEfectivas?.["FIRMA_MASIVA"] === true
  const save = useSaveFirmasConfig(proyectoId)
  const { data: pendientesRaw, refetch: refetchPendientes } = useGetFirmasPendientes(proyectoId)
  const sincronizar = useSincronizarFirmasProyecto(proyectoId)
  const { data: asignacionesRaw } = useGetUsuariosRoles(proyectoId)
  const asignar = useAsignarUsuarioRol(proyectoId)
  const asignarDesdeGrupo = useAsignarRolDesdeGrupo(proyectoId)
  const eliminarRol = useDeleteUsuarioRol(proyectoId)
  // isLocked: false → excluye usuarios dados de baja: no deben poder asignarse a un rol de firma.
  const { data: usuariosRaw } = useGetUsuarios({ pageSize: 200, isLocked: false })

  const asignaciones = asignacionesRaw?.data ?? []
  const usuarios = usuariosRaw?.data ?? []
  const registrosPendientes = pendientesRaw?.data ?? 0

  const [slots, setSlots] = useState<FirmaConfigItem[]>([])
  const [initialized, setInitialized] = useState(false)
  const [saved, setSaved] = useState(false)
  const [sincronizado, setSincronizado] = useState<{ procesados: number; slots: number } | null>(null)

  // Inicializar desde la respuesta del servidor
  if (!initialized && raw) {
    const items = (raw.data ?? []).map((s, i) => ({ ...s, orden: i + 1 }))
    setSlots(items.length > 0 ? items : [])
    setInitialized(true)
  }

  function addSlot() {
    setSlots(prev => [
      ...prev,
      {
        orden: prev.length + 1, rolNombre: "", descripcion: "", esObligatorio: true,
        tipoFirma: TIPO_FIRMA_CONFIG.DIGITAL, permiteFirmaMasiva: false,
      },
    ])
  }

  function removeSlot(index: number) {
    setSlots(prev => prev.filter((_, i) => i !== index).map((s, i) => ({ ...s, orden: i + 1 })))
  }

  function updateSlot(index: number, field: keyof FirmaConfigItem, value: string | boolean | number) {
    setSlots(prev => prev.map((s, i) => i === index ? { ...s, [field]: value } : s))
  }

  function moveUp(index: number) {
    if (index === 0) return
    setSlots(prev => {
      const arr = [...prev]
      ;[arr[index - 1], arr[index]] = [arr[index], arr[index - 1]]
      return arr.map((s, i) => ({ ...s, orden: i + 1 }))
    })
  }

  function moveDown(index: number) {
    if (index === slots.length - 1) return
    setSlots(prev => {
      const arr = [...prev]
      ;[arr[index], arr[index + 1]] = [arr[index + 1], arr[index]]
      return arr.map((s, i) => ({ ...s, orden: i + 1 }))
    })
  }

  async function handleSave() {
    const validos = slots.filter(s => s.rolNombre.trim())
    await save.mutateAsync(validos.map((s, i) => ({ ...s, orden: i + 1 })))
    setSaved(true)
    setSincronizado(null)
    setTimeout(() => setSaved(false), 2500)
    refetchPendientes()
  }

  async function handleSincronizar() {
    const result = await sincronizar.mutateAsync()
    const data = (result as any)?.data
    setSincronizado({ procesados: data?.registrosProcesados ?? 0, slots: data?.slotsSincronizados ?? 0 })
    refetchPendientes()
  }

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
        <Loader2 className="h-4 w-4 animate-spin" /> Cargando configuración...
      </div>
    )
  }

  return (
    <div className="space-y-4 max-w-2xl">
      <p className="text-sm text-muted-foreground">
        Definí los roles que deben firmar digitalmente cada registro completado, en el orden en que deben hacerlo.
        Si no configurás firmas, los registros quedarán en estado Completado sin requerir firma.
      </p>

      {saved && (
        <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 rounded-lg px-3 py-2">
          <CheckCircle2 className="h-4 w-4" /> Configuración de firmas guardada
        </div>
      )}

      {sincronizado && (
        <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 rounded-lg px-3 py-2">
          <CheckCircle2 className="h-4 w-4" />
          Sincronización completada: {sincronizado.procesados} registro(s) actualizados, {sincronizado.slots} slot(s) creados
        </div>
      )}

      {/* Advertencia: registros completados con firmas no sincronizadas */}
      {registrosPendientes > 0 && !sincronizado && (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-yellow-300 bg-yellow-50 px-4 py-3">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-yellow-600 mt-0.5 shrink-0" />
            <p className="text-sm text-yellow-800">
              Hay <strong>{registrosPendientes}</strong> registro{registrosPendientes !== 1 ? "s" : ""} completado{registrosPendientes !== 1 ? "s" : ""} con slots de firma desactualizados.
              La nueva configuración no se aplicará a esos registros hasta que los sincronices.
            </p>
          </div>
          <ConfirmActionDialog
            trigger={
              <>
                <RefreshCw className="h-3.5 w-3.5" />
                Aplicar a registros
              </>
            }
            triggerClassName="shrink-0 inline-flex items-center gap-1.5 rounded-md border border-yellow-400 bg-white px-3 py-1.5 text-sm font-medium text-yellow-800 hover:bg-yellow-100 transition-colors"
            title="¿Sincronizar firmas en registros existentes?"
            description={
              <>
                Esto actualizará los slots de firma de <strong>{registrosPendientes} registro{registrosPendientes !== 1 ? "s" : ""}</strong> en estado Completado,
                aplicando la configuración actual. Las firmas ya registradas no se modificarán.
              </>
            }
            confirmText="Sincronizar"
            pendingText="Sincronizando..."
            onConfirm={handleSincronizar}
          />
        </div>
      )}

      {/* Lista de slots */}
      <div className="space-y-2">
        {slots.length === 0 && (
          <div className="rounded-lg border border-dashed bg-gray-50 p-6 text-center text-sm text-muted-foreground">
            Sin firmas configuradas. Agregá al menos un rol para requerir firma en los registros.
          </div>
        )}

        {slots.map((slot, i) => (
          <div key={i} className="flex items-start gap-2 rounded-lg border bg-white p-3">
            {/* Orden + mover */}
            <div className="flex flex-col items-center gap-0.5 pt-1 shrink-0">
              <span className="text-xs font-bold text-gray-400 w-5 text-center">{i + 1}</span>
              <button
                type="button"
                onClick={() => moveUp(i)}
                disabled={i === 0}
                className="text-gray-400 hover:text-gray-600 disabled:opacity-0 transition-colors"
                aria-label="Subir"
              >
                <ChevronUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => moveDown(i)}
                disabled={i === slots.length - 1}
                className="text-gray-400 hover:text-gray-600 disabled:opacity-0 transition-colors"
                aria-label="Bajar"
              >
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>

            {/* Campos */}
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-600">Rol *</label>
                <Input
                  value={slot.rolNombre}
                  onChange={(e) => updateSlot(i, "rolNombre", e.target.value)}
                  placeholder="Ej: Supervisor, Cliente, Inspector"
                  className="h-8 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-600">Descripción</label>
                <Input
                  value={slot.descripcion}
                  onChange={(e) => updateSlot(i, "descripcion", e.target.value)}
                  placeholder="Ej: Supervisor de obra"
                  className="h-8 text-sm"
                />
              </div>

              {/* Modo de firma */}
              <div className="sm:col-span-1">
                <label className="text-[11px] text-gray-500 block mb-1">Modo de firma</label>
                <select
                  value={slot.tipoFirma}
                  onChange={(e) => updateSlot(i, "tipoFirma", Number(e.target.value))}
                  className="h-8 w-full text-sm border border-input bg-white rounded-md px-2"
                >
                  <option value={TIPO_FIRMA_CONFIG.DIGITAL}>{TIPO_FIRMA_CONFIG_LABEL[TIPO_FIRMA_CONFIG.DIGITAL]}</option>
                  <option value={TIPO_FIRMA_CONFIG.FISICA}>{TIPO_FIRMA_CONFIG_LABEL[TIPO_FIRMA_CONFIG.FISICA]}</option>
                </select>
                {slot.tipoFirma === TIPO_FIRMA_CONFIG.FISICA && (
                  <p className="text-[10px] text-amber-700 mt-0.5">
                    Se marca al cargar el PDF físico.
                  </p>
                )}
              </div>

              {/* Obligatorio */}
              <div className="sm:col-span-1 flex items-center justify-between pt-1">
                <div className="flex items-center gap-2">
                  <Toggle
                    checked={slot.esObligatorio}
                    onChange={(v) => updateSlot(i, "esObligatorio", v)}
                  />
                  <span className="text-xs text-gray-600">
                    {slot.esObligatorio ? "Obligatorio" : "Opcional"}
                    <span className="text-gray-400 ml-1">
                      {slot.esObligatorio
                        ? "— no avanza sin firma"
                        : "— puede quedar vacío"}
                    </span>
                  </span>
                </div>
              </div>

              {/* Firma en lote. Habilitarlo para el rol de quien EJECUTA es lo que
                  conviene no hacer: su firma atestigua que el trabajo se hizo. */}
              {loteActivo && (
                <div className="sm:col-span-2 flex items-center gap-2 pt-1 border-t">
                  <Toggle
                    checked={slot.permiteFirmaMasiva}
                    onChange={(v) => updateSlot(i, "permiteFirmaMasiva", v)}
                  />
                  <span className="text-xs text-gray-600">
                    Puede firmar en lote
                    <span className="text-gray-400 ml-1">
                      {slot.permiteFirmaMasiva
                        ? "— hasta 50 registros de una, desde Ejecución → Firmas"
                        : "— sólo de a uno, desde el registro"}
                    </span>
                  </span>
                </div>
              )}
            </div>

            {/* Eliminar */}
            <button
              type="button"
              onClick={() => removeSlot(i)}
              className="text-gray-300 hover:text-red-500 transition-colors pt-1 shrink-0"
              aria-label="Eliminar"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      {/* Acciones */}
      <div className="flex items-center gap-3 pt-2">
        <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={addSlot}>
          <Plus className="h-4 w-4" /> Agregar rol
        </Button>
        <TraerFirmasDeProyectoDialog
          proyectoIdActual={proyectoId}
          haySlotsCargados={slots.length > 0}
          onTraer={(traidos) => {
            setSlots(traidos)
            setSaved(false)
            setSincronizado(null)
          }}
        />
        <Button
          size="sm"
          className="gap-1.5"
          onClick={handleSave}
          disabled={save.isPending}
        >
          {save.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {save.isPending ? "Guardando..." : "Guardar configuración"}
        </Button>
      </div>

      {save.isError && (
        <p className="text-sm text-red-600">
          {(save.error as Error)?.message ?? "Error al guardar"}
        </p>
      )}

      {/* Asignación de usuarios por rol */}
      {slots.length > 0 && (
        <>
          <Separator />
          <UsuariosRolesSection
            slots={slots}
            asignaciones={asignaciones}
            usuarios={usuarios}
            onAsignar={(userId, rolNombre) => asignar.mutate({ userId, rolNombre })}
            onAsignarDesdeGrupo={(grupoId, rolNombre) => asignarDesdeGrupo.mutateAsync({ grupoId, rolNombre })}
            onEliminar={(id) => eliminarRol.mutate(id)}
            isAsignando={asignar.isPending}
            isAsignandoGrupo={asignarDesdeGrupo.isPending}
          />
        </>
      )}
    </div>
  )
}

// ─── Sección usuarios por rol ─────────────────────────────────────────────────

import type { ProyectoUsuarioRol } from "@/features/proyectos/types"
import type { Usuario } from "@/features/usuarios/types"
import type { FirmaConfigItem as SlotItem } from "@/features/proyectos/types"

function UsuariosRolesSection({
  slots,
  asignaciones,
  usuarios,
  onAsignar,
  onAsignarDesdeGrupo,
  onEliminar,
  isAsignando,
  isAsignandoGrupo,
}: {
  slots: SlotItem[]
  asignaciones: ProyectoUsuarioRol[]
  usuarios: Usuario[]
  onAsignar: (userId: string, rolNombre: string) => void
  onAsignarDesdeGrupo: (grupoId: string, rolNombre: string) => Promise<{ agregados: number; reactivados: number; existentes: number } | unknown>
  onEliminar: (id: string) => void
  isAsignando: boolean
  isAsignandoGrupo: boolean
}) {
  const [rolSeleccionado, setRolSeleccionado] = useState<string>("")
  const [userSeleccionado, setUserSeleccionado] = useState<string>("")
  const [grupoSeleccionado, setGrupoSeleccionado] = useState<string>("")
  const [resultadoGrupo, setResultadoGrupo] = useState<{ agregados: number; reactivados: number; existentes: number } | null>(null)

  const { data: gruposRaw } = useGetUsuariosGrupos()
  const grupos = gruposRaw?.data ?? []

  const roles = slots.map((s) => s.rolNombre).filter(Boolean)

  function handleAsignar() {
    if (!rolSeleccionado || !userSeleccionado) return
    onAsignar(userSeleccionado, rolSeleccionado)
    setUserSeleccionado("")
  }

  async function handleAsignarDesdeGrupo() {
    if (!rolSeleccionado || !grupoSeleccionado) return
    setResultadoGrupo(null)
    const res = (await onAsignarDesdeGrupo(grupoSeleccionado, rolSeleccionado)) as
      | { agregados: number; reactivados: number; existentes: number }
      | undefined
    if (res && typeof res.agregados === "number") {
      setResultadoGrupo({ agregados: res.agregados, reactivados: res.reactivados, existentes: res.existentes })
      setTimeout(() => setResultadoGrupo(null), 4000)
    }
    setGrupoSeleccionado("")
  }

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-gray-800">Usuarios por rol</h3>
        <p className="text-xs text-muted-foreground mt-0.5">
          Asigná qué usuarios pueden firmar como cada rol. Solo los usuarios asignados podrán firmar ese rol.
        </p>
      </div>

      {/* Asignaciones existentes agrupadas por rol */}
      <div className="space-y-2">
        {roles.map((rol) => {
          const asigs = asignaciones.filter((a) => a.rolNombre === rol)
          return (
            <div key={rol} className="rounded-lg border bg-white p-3 space-y-2">
              <p className="text-xs font-semibold text-gray-700">{rol}</p>
              {asigs.length === 0 ? (
                <p className="text-xs text-gray-400 italic">Sin usuarios asignados — cualquier usuario puede firmar</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {asigs.map((a) => (
                    <span
                      key={a.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-xs font-medium"
                    >
                      {a.userName}
                      <button
                        type="button"
                        onClick={() => onEliminar(a.id)}
                        className="hover:text-red-500 transition-colors"
                        aria-label="Quitar"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Formulario para agregar asignación. En mobile se apila a ancho completo;
          en desktop queda en fila. Los <select> nativos llevan w-full + min-w-0
          para no desbordar la pantalla cuando un nombre de usuario es largo. */}
      <div className="flex flex-col sm:flex-row sm:items-end gap-2">
        <div className="space-y-2 w-full sm:w-auto">
          <label className="block text-xs font-medium text-gray-600">Rol</label>
          <select
            value={rolSeleccionado}
            onChange={(e) => setRolSeleccionado(e.target.value)}
            className="h-8 w-full sm:w-44 min-w-0 rounded-md border border-input bg-white px-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Seleccionar rol...</option>
            {roles.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>

        <div className="space-y-2 w-full sm:w-auto">
          <label className="block text-xs font-medium text-gray-600">Usuario</label>
          <select
            value={userSeleccionado}
            onChange={(e) => setUserSeleccionado(e.target.value)}
            className="h-8 w-full sm:w-52 min-w-0 rounded-md border border-input bg-white px-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Seleccionar usuario...</option>
            {usuarios.map((u) => (
              <option key={u.id} value={u.id}>{u.userName}</option>
            ))}
          </select>
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          className="gap-1.5 w-full sm:w-auto sm:self-end"
          onClick={handleAsignar}
          disabled={!rolSeleccionado || !userSeleccionado || isAsignando}
        >
          {isAsignando ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
          Asignar
        </Button>
      </div>

      {/* Bulk-add desde grupo: asigna el rol seleccionado arriba a TODOS los
          miembros activos del grupo elegido. Idempotente. */}
      <div className="rounded-md border border-dashed bg-gray-50 p-3 space-y-2">
        <div>
          <p className="text-xs font-semibold text-gray-700">Asignar desde grupo</p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Asigna el rol seleccionado a todos los miembros activos del grupo.
            Los ya asignados se saltean.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-end gap-2">
          <div className="space-y-2 w-full sm:w-auto">
            <label className="block text-xs font-medium text-gray-600">Grupo</label>
            <select
              value={grupoSeleccionado}
              onChange={(e) => setGrupoSeleccionado(e.target.value)}
              className="h-8 w-full sm:w-52 min-w-0 rounded-md border border-input bg-white px-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Seleccionar grupo...</option>
              {grupos.map((g) => (
                <option key={g.id} value={g.id}>{g.nombre}</option>
              ))}
            </select>
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            className="gap-1.5 w-full sm:w-auto sm:self-end"
            onClick={handleAsignarDesdeGrupo}
            disabled={!rolSeleccionado || !grupoSeleccionado || isAsignandoGrupo}
          >
            {isAsignandoGrupo ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            Asignar grupo al rol
          </Button>
        </div>
        {!rolSeleccionado && grupoSeleccionado && (
          <p className="text-[11px] text-amber-700">Elegí un rol arriba para asignar el grupo.</p>
        )}
        {resultadoGrupo && (
          <p className="text-[11px] text-green-700">
            {resultadoGrupo.agregados} agregado(s)
            {resultadoGrupo.reactivados > 0 && `, ${resultadoGrupo.reactivados} reactivado(s)`}
            {resultadoGrupo.existentes > 0 && `, ${resultadoGrupo.existentes} ya asignado(s)`}.
          </p>
        )}
      </div>
    </div>
  )
}

// ─── Toggle ───────────────────────────────────────────────────────────────────

function Toggle({
  checked, onChange, disabled = false,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-none disabled:opacity-50 disabled:cursor-not-allowed ${
        checked ? "bg-blue-600" : "bg-gray-200"
      }`}
    >
      <span
        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-4" : "translate-x-0"
        }`}
      />
    </button>
  )
}

// ─── Tab Modelo 3D: descripción + link al visor ───────────────────────────────

function TabModelo3D({ proyecto }: { proyecto: Proyecto }) {
  const habilitado = proyecto.funcionalidadesEfectivas?.MAQUETA_3D !== false

  return (
    <div className="max-w-2xl space-y-4">
      <div className="rounded-lg border bg-white p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="rounded-md bg-blue-50 border border-blue-100 p-2 shrink-0">
            <Box className="h-6 w-6 text-blue-700" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-gray-900">Maqueta 3D del proyecto</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Visualizador interactivo de los modelos 3D del proyecto (IFC / NWD). Permite
              recorrer la instalación, filtrar entidades por sistema, subsistema o
              especialidad, y ver el estado de avance de cada elemento pintado sobre el modelo.
            </p>
          </div>
        </div>

        <ul className="text-sm text-muted-foreground space-y-1.5 pl-2">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
            <span>Cargar archivos 3D (IFC, NWD) desde la sección de gestión de modelos.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
            <span>Vincular entidades del modelo con elementos del alcance por TAG.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
            <span>Pintar el modelo por estado de la tarea, especialidad o avance físico.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
            <span>Aislar / filtrar sub-conjuntos del modelo por sistema o subsistema.</span>
          </li>
        </ul>

        {habilitado ? (
          <div className="flex items-center justify-end pt-2">
            <Link
              href={`/alcance/proyectos/${proyecto.id}/modelo-3d`}
              className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700 transition-colors"
            >
              <Box className="h-4 w-4" />
              Abrir Modelo 3D
            </Link>
          </div>
        ) : (
          <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
            <div>
              <p className="font-medium">Modelo 3D deshabilitado para este proyecto.</p>
              <p className="text-xs mt-0.5">
                Activá la funcionalidad <span className="font-medium">MAQUETA_3D</span> en la pestaña
                Configuración para poder usar el visor.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Tab Pendientes: matriz acción × grupos ───────────────────────────────────

function TabPendientes({ proyectoId }: { proyectoId: string }) {
  return <PendientesAutorizacionSection proyectoId={proyectoId} />
}

// ─── Tab Calidad: quién firma cada etapa del informe ───────────────────

function TabCalidad({ proyectoId }: { proyectoId: string }) {
  const { data: raw } = useGetProyecto(proyectoId)
  const proyecto = (raw as { data?: Proyecto } | undefined)?.data ?? (raw as Proyecto | undefined)
  // Los grupos habilitados como área de seguimiento: los mismos que va a ofrecer el
  // alta, para no proponer por defecto algo que después la pantalla no lista.
  const { data: gruposRaw } = useGetUsuariosGrupos('calidad')
  const update = useAsignarCalidadSeguimiento(proyectoId)
  const [error, setError] = useState<string | null>(null)

  const grupos = (gruposRaw?.data ?? []).filter((g) => g.usoCalidadSeguimiento)
  const actual = proyecto?.calidadGrupoSeguimientoId ?? null

  async function cambiar(valor: string | null) {
    setError(null)
    try {
      await update.mutateAsync(!valor || valor === SIN_SEGUIMIENTO ? null : valor)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <div className="space-y-2 rounded-lg border bg-white p-4">
      <div>
        <p className="text-sm font-medium text-gray-900">Área de seguimiento por defecto</p>
        <p className="text-xs text-muted-foreground">
          La que el alta de un informe propone sin que haya que elegirla. Se puede
          cambiar en cada informe. Quién controla cada paso sale del informe: el área de
          seguimiento evalúa y aprueba el cierre, el área afectada resuelve.
        </p>
      </div>

      <Select
        value={actual ?? SIN_SEGUIMIENTO}
        onValueChange={cambiar}
        disabled={update.isPending}
      >
        <SelectTrigger className="w-full max-w-sm">
          <SelectValue>
            {actual ? (grupos.find((g) => g.id === actual)?.nombre ?? '—') : 'Sin área por defecto'}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={SIN_SEGUIMIENTO}>Sin área por defecto</SelectItem>
          {grupos.map((g) => (
            <SelectItem key={g.id} value={g.id}>{g.nombre}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {grupos.length === 0 && (
        <p className="text-xs text-amber-700">
          Ningún grupo está habilitado como área de seguimiento. Se marca en
          Configuración → Grupos de usuarios.
        </p>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
}

// ─── Export ───────────────────────────────────────────────────────────────────

/**
 * Detalle/gestión de un proyecto (tabs: datos, configuración, usuarios, firmas,
 * pendientes, modelo 3D). Se renderiza desde dos rutas con distinto breadcrumb:
 *  - /alcance/proyectos/[id]        (contexto="alcance", vía "Alcance → Proyecto")
 *  - /configuracion/proyectos/[id]  (contexto="config",  vía "Configuración → Proyectos")
 */
export function ProyectoDetalle({ id, contexto }: { id: string; contexto: ProyectoDetalleContexto }) {
  return (
    <Suspense>
      <ProyectoDetailContent id={id} contexto={contexto} />
    </Suspense>
  )
}
