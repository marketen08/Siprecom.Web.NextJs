"use client"

import { useState } from "react"
import { Pencil, Plus, Trash2 } from "lucide-react"

import { tablasProyecto as apiTablas, testpacks as apiTestpacks } from "@/features/soldadura/api/use-juntas"
import { TABLA_PROYECTO_LABEL, TablaProyecto } from "@/features/soldadura/types-juntas"
import { CamposAdicionalesAdmin } from "@/features/soldadura/components/campos-adicionales-admin"
import {
  Campo, ConfirmarBorrado, Encabezado, ErrorTexto, FilaVacia, opcional, usePermisosSoldadura,
} from "@/features/soldadura/components/comunes"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

/** "TP" es la pestaña de TestPacks; las otras dos son tablas del proyecto. */
type Pestania = "TP" | "CAMPOS" | TablaProyecto

interface Form {
  id?: string
  pestania: Pestania
  codigo: string
  descripcion: string
}

interface Fila {
  id: string
  codigo: string
  descripcion: string | null
  /** Cuántas juntas (TestPack) o si alguna hoja lo usa (tablas). */
  uso: string
  enUso: boolean
}

const PESTANIAS: { valor: Pestania; label: string; ayuda: string }[] = [
  { valor: "TP", label: "TestPacks", ayuda: "Los paquetes de prueba hidráulica. Cada junta dice en qué TestPack se prueba." },
  { valor: TablaProyecto.SubArea, label: "Subáreas", ayuda: "Subdivisiones del área para ordenar las hojas de isométrico. El área es la de la plataforma." },
  { valor: TablaProyecto.Cuadernillo, label: "Cuadernillos", ayuda: "Los cuadernillos en que se agrupan las hojas de isométrico." },
  { valor: "CAMPOS", label: "Campos adicionales", ayuda: "Las columnas Data1, Data2… del programa: cada proyecto les pone nombre y tipo. Aparecen en las fichas de isométrico o de junta y en el Excel." },
]

/**
 * Las tablas chicas propias del proyecto: TestPacks, subáreas y cuadernillos. Área y
 * módulo no están acá porque se toman de la plataforma.
 */
export default function EstructuraPage() {
  const testpacks = apiTestpacks.useList()
  const tablas = apiTablas.useList()
  const crearTp = apiTestpacks.useCreate()
  const actualizarTp = apiTestpacks.useUpdate()
  const borrarTp = apiTestpacks.useDelete()
  const crearTabla = apiTablas.useCreate()
  const actualizarTabla = apiTablas.useUpdate()
  const borrarTabla = apiTablas.useDelete()
  const { parametros, padron } = usePermisosSoldadura()

  const [pestania, setPestania] = useState<Pestania>("TP")
  const [form, setForm] = useState<Form | null>(null)
  const [aBorrar, setABorrar] = useState<Fila | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Los TestPacks los carga también quien carga juntas; las tablas, Supervisor o más.
  const puede = pestania === "TP" ? padron : parametros
  const cargando = pestania === "TP" ? testpacks.isLoading : tablas.isLoading
  const filas: Fila[] = pestania === "TP"
    ? (testpacks.data ?? []).map((t) => ({ id: t.id, codigo: t.codigo, descripcion: t.descripcion ?? null, uso: `${t.juntas} juntas`, enUso: t.juntas > 0 }))
    : pestania === "CAMPOS" ? []
    : (tablas.data ?? []).filter((t) => t.tabla === pestania)
        .map((t) => ({ id: t.id, codigo: t.codigo, descripcion: t.descripcion ?? null, uso: t.enUso ? "Sí" : "No", enUso: t.enUso }))
  const info = PESTANIAS.find((p) => p.valor === pestania)!

  async function guardar() {
    if (!form) return
    setError(null)
    const base = { codigo: form.codigo.trim(), descripcion: opcional(form.descripcion) }
    try {
      if (form.pestania === "CAMPOS") return
      if (form.pestania === "TP") {
        if (form.id) await actualizarTp.mutateAsync({ id: form.id, ...base })
        else await crearTp.mutateAsync(base)
      } else {
        const payload = { ...base, tabla: form.pestania }
        if (form.id) await actualizarTabla.mutateAsync({ id: form.id, ...payload })
        else await crearTabla.mutateAsync(payload)
      }
      setForm(null)
    } catch (e) { setError((e as Error).message) }
  }

  const guardando = crearTp.isPending || actualizarTp.isPending || crearTabla.isPending || actualizarTabla.isPending
  const nombre = (p: Pestania) => (p === "TP" ? "TestPack" : p === "CAMPOS" ? "Campo" : TABLA_PROYECTO_LABEL[p])

  return (
    <div className="space-y-4">
      <Encabezado
        titulo="Estructura del proyecto"
        descripcion="TestPacks, subáreas y cuadernillos del proyecto. Área y módulo se toman de la plataforma."
      >
        {pestania !== "CAMPOS" && (
          <Button className="gap-2" disabled={!puede} onClick={() => { setError(null); setForm({ pestania, codigo: "", descripcion: "" }) }}>
            <Plus className="h-4 w-4" /> Nuevo {nombre(pestania).toLowerCase()}
          </Button>
        )}
      </Encabezado>

      <div className="flex flex-wrap gap-1 border-b">
        {PESTANIAS.map((p) => (
          <button key={String(p.valor)} type="button" onClick={() => setPestania(p.valor)}
            className={`px-3 py-2 text-sm -mb-px border-b-2 ${pestania === p.valor ? "border-blue-600 font-medium text-blue-700" : "border-transparent text-muted-foreground hover:text-foreground"}`}>
            {p.label}
          </button>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">{info.ayuda}</p>

      {pestania === "CAMPOS" ? <CamposAdicionalesAdmin /> : <>
      {!form && !aBorrar && <ErrorTexto error={error} />}

      <div className="rounded-lg border bg-white overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-40 font-semibold text-gray-700">Código</TableHead>
              <TableHead className="font-semibold text-gray-700">Descripción</TableHead>
              <TableHead className="w-28 font-semibold text-gray-700">{pestania === "TP" ? "Juntas" : "En uso"}</TableHead>
              <TableHead className="w-28 font-semibold text-gray-700 text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {cargando || filas.length === 0 ? (
              <FilaVacia columnas={4} cargando={cargando} vacio="No hay nada cargado." />
            ) : filas.map((f) => (
              <TableRow key={f.id}>
                <TableCell className="font-mono font-medium">{f.codigo}</TableCell>
                <TableCell className="text-sm">{f.descripcion || "—"}</TableCell>
                <TableCell className="text-sm tabular-nums">{f.uso}</TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <Button size="icon" variant="ghost" className="h-8 w-8" disabled={!puede} title="Editar"
                    onClick={() => { setError(null); setForm({ id: f.id, pestania, codigo: f.codigo, descripcion: f.descripcion ?? "" }) }}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-red-600" disabled={!puede || f.enUso}
                    title={f.enUso ? "Está en uso." : "Eliminar"} onClick={() => { setError(null); setABorrar(f) }}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      </>}

      <Sheet open={form !== null} onOpenChange={(v) => !v && setForm(null)}>
        <SheetContent className="w-full sm:max-w-md! overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{form?.id ? "Editar" : "Nuevo"} {form ? nombre(form.pestania).toLowerCase() : ""}</SheetTitle>
            <SheetDescription>El código es único en el proyecto.</SheetDescription>
          </SheetHeader>
          {form && (
            <div className="mt-6 px-4 space-y-3">
              <Campo label="Código"><Input value={form.codigo} onChange={(e) => setForm({ ...form, codigo: e.target.value })} className="font-mono" /></Campo>
              <Campo label="Descripción"><Input value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })} /></Campo>
              <ErrorTexto error={error} />
              <div className="flex gap-2 pt-2">
                <Button className="flex-1" onClick={guardar} disabled={!form.codigo.trim() || guardando}>{guardando ? "Guardando..." : "Guardar"}</Button>
                <Button variant="outline" className="flex-1" onClick={() => setForm(null)}>Cancelar</Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <ConfirmarBorrado
        abierto={aBorrar !== null}
        titulo={`Eliminar ${nombre(pestania).toLowerCase()}`}
        descripcion={<>¿Eliminar <strong>{aBorrar?.codigo}</strong>?</>}
        pendiente={borrarTp.isPending || borrarTabla.isPending}
        error={error}
        onCancelar={() => setABorrar(null)}
        onConfirmar={async () => {
          try {
            if (pestania === "TP") await borrarTp.mutateAsync(aBorrar!.id)
            else await borrarTabla.mutateAsync(aBorrar!.id)
            setABorrar(null)
          } catch (e) { setError((e as Error).message) }
        }}
      />
    </div>
  )
}
