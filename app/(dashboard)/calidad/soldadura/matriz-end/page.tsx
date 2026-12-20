"use client"

import { useState } from "react"
import { Pencil, Plus, Trash2 } from "lucide-react"

import { clases as apiClases, matrizEnd as api, useCatalogos, useResolverMatrizEnd } from "@/features/soldadura/api/use-soldadura"
import { Catalogo, MetodoEnsayo, type CatalogoItem, type FilaMatrizEnd, type ResultadoMatrizEnd } from "@/features/soldadura/types"
import {
  CLASE_SELECT, Campo, ConfirmarBorrado, Encabezado, ErrorTexto, FilaVacia, numero, opcional, usePermisosSoldadura,
} from "@/features/soldadura/components/comunes"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

/** Los métodos que entran en la matriz: todos menos la visual, que va siempre al 100%. */
const METODOS: { valor: MetodoEnsayo; label: string }[] = [
  { valor: MetodoEnsayo.RT, label: "RT — Radiografía" },
  { valor: MetodoEnsayo.UT, label: "UT — Ultrasonido" },
  { valor: MetodoEnsayo.PT, label: "LP — Líquidos penetrantes" },
  { valor: MetodoEnsayo.MT, label: "PM — Partículas magnéticas" },
  { valor: MetodoEnsayo.PMI, label: "PMI" },
  { valor: MetodoEnsayo.Dureza, label: "Dureza" },
]
const codigoMetodo = (m: MetodoEnsayo) => METODOS.find((x) => x.valor === m)?.label.split(" ")[0] ?? String(m)

interface Form {
  id?: string
  claseId: string
  tipoJunta: string
  material: string
  metodo: MetodoEnsayo
  porcentaje: string
  observaciones: string
}

/**
 * Matriz de END del proyecto: qué porcentaje de las juntas se ensaya con cada método,
 * por clase, tipo de soldadura y material. Tipo o material vacíos valen para cualquiera;
 * si varias filas aplican a una junta, gana la más específica. La visual no está: va
 * siempre al 100%.
 */
export default function MatrizEndPage() {
  const { data, isLoading } = api.useList()
  const clases = apiClases.useList()
  const catalogos = useCatalogos()
  const crear = api.useCreate()
  const actualizar = api.useUpdate()
  const borrar = api.useDelete()
  const resolver = useResolverMatrizEnd()
  const { parametros } = usePermisosSoldadura()

  const [form, setForm] = useState<Form | null>(null)
  const [aBorrar, setABorrar] = useState<FilaMatrizEnd | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [prueba, setPrueba] = useState({ claseId: "", tipoJunta: "", material: "" })
  const [resultado, setResultado] = useState<ResultadoMatrizEnd[] | null>(null)

  const items = catalogos.data?.items ?? []
  const tipos = items.filter((i) => i.catalogo === Catalogo.TipoSoldadura)
  const materiales = items.filter((i) => i.catalogo === Catalogo.Material)
  const lista = data ?? []

  async function guardar() {
    if (!form) return
    setError(null)
    const payload = {
      claseId: form.claseId, tipoJunta: opcional(form.tipoJunta), material: opcional(form.material),
      metodo: form.metodo, porcentaje: numero(form.porcentaje) ?? 0, observaciones: opcional(form.observaciones),
    }
    try {
      if (form.id) await actualizar.mutateAsync({ id: form.id, ...payload })
      else await crear.mutateAsync(payload)
      setForm(null)
    } catch (e) { setError((e as Error).message) }
  }

  async function probar() {
    setResultado(await resolver.mutateAsync({ claseId: prueba.claseId, tipoJunta: opcional(prueba.tipoJunta), material: opcional(prueba.material) }))
  }

  return (
    <div className="space-y-4">
      <Encabezado
        titulo="Matriz de END"
        descripcion="Qué porcentaje de las juntas se ensaya con cada método, por clase (piping class), tipo de soldadura y material. Tipo o material vacíos valen para cualquiera; si varias filas aplican, gana la más específica. La visual va siempre al 100% y no figura acá."
      >
        <Button className="gap-2" disabled={!parametros || (clases.data ?? []).length === 0}
          onClick={() => { setError(null); setForm({ claseId: (clases.data ?? [])[0]?.id ?? "", tipoJunta: "", material: "", metodo: MetodoEnsayo.RT, porcentaje: "", observaciones: "" }) }}>
          <Plus className="h-4 w-4" /> Nueva fila
        </Button>
      </Encabezado>

      {!form && !aBorrar && <ErrorTexto error={error} />}

      <div className="rounded-lg border bg-white overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-28 font-semibold text-gray-700">Clase</TableHead>
              <TableHead className="w-32 font-semibold text-gray-700">Tipo</TableHead>
              <TableHead className="w-32 font-semibold text-gray-700">Material</TableHead>
              <TableHead className="w-24 font-semibold text-gray-700">END</TableHead>
              <TableHead className="w-24 font-semibold text-gray-700 text-right">%</TableHead>
              <TableHead className="font-semibold text-gray-700">Observaciones</TableHead>
              <TableHead className="w-28 font-semibold text-gray-700 text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading || lista.length === 0 ? (
              <FilaVacia columnas={7} cargando={isLoading} vacio="La matriz de END está vacía." />
            ) : lista.map((f) => (
              <TableRow key={f.id}>
                <TableCell className="font-mono font-medium">{f.claseCodigo}</TableCell>
                <TableCell className="font-mono text-sm">{f.tipoJunta ?? <span className="font-sans text-muted-foreground">Cualquiera</span>}</TableCell>
                <TableCell className="font-mono text-sm">{f.material ?? <span className="font-sans text-muted-foreground">Cualquiera</span>}</TableCell>
                <TableCell className="font-mono text-sm">{codigoMetodo(f.metodo)}</TableCell>
                <TableCell className="text-right tabular-nums font-medium">{f.porcentaje}%</TableCell>
                <TableCell className="text-sm">{f.observaciones || "—"}</TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <Button size="icon" variant="ghost" className="h-8 w-8" disabled={!parametros} title="Editar"
                    onClick={() => {
                      setError(null)
                      setForm({ id: f.id, claseId: f.claseId, tipoJunta: f.tipoJunta ?? "", material: f.material ?? "", metodo: f.metodo, porcentaje: String(f.porcentaje), observaciones: f.observaciones ?? "" })
                    }}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8 text-red-600" disabled={!parametros} title="Eliminar"
                    onClick={() => { setError(null); setABorrar(f) }}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* ── Probar la matriz ─────────────────────────────────────────────── */}
      <div className="rounded-lg border bg-white p-4 space-y-3 max-w-3xl">
        <p className="text-sm font-medium">Probar con una junta</p>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <Campo label="Clase">
            <select value={prueba.claseId} onChange={(e) => setPrueba({ ...prueba, claseId: e.target.value })} className={CLASE_SELECT}>
              <option value="">Elegí…</option>
              {(clases.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.codigo}</option>)}
            </select>
          </Campo>
          <Campo label="Tipo"><Opcion valores={tipos} value={prueba.tipoJunta} onChange={(v) => setPrueba({ ...prueba, tipoJunta: v })} /></Campo>
          <Campo label="Material"><Opcion valores={materiales} value={prueba.material} onChange={(v) => setPrueba({ ...prueba, material: v })} /></Campo>
          <Button variant="outline" onClick={probar} disabled={!prueba.claseId || resolver.isPending}>Ver porcentajes</Button>
        </div>
        {resultado && (
          resultado.length === 0
            ? <p className="text-sm text-amber-700">Ninguna fila aplica: esa junta solo lleva la visual.</p>
            : <ul className="text-sm space-y-0.5">
                {resultado.map((r) => (
                  <li key={r.metodo}><span className="font-mono font-medium">{codigoMetodo(r.metodo)}</span> {r.porcentaje}% <span className="text-muted-foreground">— por {r.criterio}</span></li>
                ))}
                <li className="text-muted-foreground">VT 100% (siempre)</li>
              </ul>
        )}
      </div>

      <Sheet open={form !== null} onOpenChange={(v) => !v && setForm(null)}>
        <SheetContent className="w-full sm:max-w-md! overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{form?.id ? "Editar fila" : "Nueva fila"}</SheetTitle>
            <SheetDescription>Una fila por combinación de clase, tipo, material y método.</SheetDescription>
          </SheetHeader>
          {form && (
            <div className="mt-6 px-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Campo label="Clase" className="col-span-2">
                  <select value={form.claseId} onChange={(e) => setForm({ ...form, claseId: e.target.value })} className={CLASE_SELECT}>
                    {(clases.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.codigo}{c.descripcion ? ` — ${c.descripcion}` : ""}</option>)}
                  </select>
                </Campo>
                <Campo label="Tipo"><Opcion valores={tipos} value={form.tipoJunta} onChange={(v) => setForm({ ...form, tipoJunta: v })} /></Campo>
                <Campo label="Material"><Opcion valores={materiales} value={form.material} onChange={(v) => setForm({ ...form, material: v })} /></Campo>
                <Campo label="END">
                  <select value={form.metodo} onChange={(e) => setForm({ ...form, metodo: Number(e.target.value) as MetodoEnsayo })} className={CLASE_SELECT}>
                    {METODOS.map((m) => <option key={m.valor} value={m.valor}>{m.label}</option>)}
                  </select>
                </Campo>
                <Campo label="Porcentaje"><Input value={form.porcentaje} inputMode="decimal" onChange={(e) => setForm({ ...form, porcentaje: e.target.value })} placeholder="10" /></Campo>
                <Campo label="Observaciones" className="col-span-2"><Input value={form.observaciones} onChange={(e) => setForm({ ...form, observaciones: e.target.value })} /></Campo>
              </div>
              <ErrorTexto error={error} />
              <div className="flex gap-2 pt-2">
                <Button className="flex-1" onClick={guardar} disabled={!form.claseId || numero(form.porcentaje) == null || crear.isPending || actualizar.isPending}>
                  {crear.isPending || actualizar.isPending ? "Guardando..." : "Guardar"}
                </Button>
                <Button variant="outline" className="flex-1" onClick={() => setForm(null)}>Cancelar</Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <ConfirmarBorrado
        abierto={aBorrar !== null}
        titulo="Eliminar fila"
        descripcion={<>¿Eliminar la fila de <strong>{aBorrar ? codigoMetodo(aBorrar.metodo) : ""}</strong> para la clase {aBorrar?.claseCodigo}?</>}
        pendiente={borrar.isPending}
        error={error}
        onCancelar={() => setABorrar(null)}
        onConfirmar={async () => { try { await borrar.mutateAsync(aBorrar!.id); setABorrar(null) } catch (e) { setError((e as Error).message) } }}
      />
    </div>
  )
}

/** Un selector de catálogo con "Cualquiera", o texto libre si el catálogo todavía está vacío. */
function Opcion({ valores, value, onChange }: { valores: CatalogoItem[]; value: string; onChange: (v: string) => void }) {
  if (valores.length === 0) return <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder="Cualquiera" />
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={CLASE_SELECT}>
      <option value="">Cualquiera</option>
      {valores.map((v) => <option key={v.id} value={v.codigo}>{v.codigo}{v.descripcion ? ` — ${v.descripcion}` : ""}</option>)}
    </select>
  )
}
