"use client"

import { useMemo } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { proyectoSchema, type ProyectoFormInput, type ProyectoFormValues } from "../schema"
import { ESTADO_PROYECTO, type Proyecto } from "../types"
import { useGetClientesSelect } from "@/features/clientes/api/use-get-clientes-select"
import { useGetProyectosSelect } from "../api/use-get-proyectos-select"
import { useGetMisEquipos } from "@/features/equipos/api/use-equipos"
import {
  FUNCIONALIDAD,
  useFuncionalidadPlataforma,
} from "@/features/funcionalidades/api/use-funcionalidades-plataforma"
import { Combobox, type ComboboxOption } from "@/components/ui/combobox"
import { usePlantillas } from "@/features/qaqc/api/use-qaqc"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface ProyectoFormProps {
  defaultValues?: Partial<Proyecto>
  onSubmit: (values: ProyectoFormValues) => void
  isPending: boolean
  onCancel: () => void
  /** Si true, muestra la sección "Heredar de proyecto" + checkboxes. Default: false. */
  mostrarClonado?: boolean
  /**
   * Si el form incluye el select de Estado. Default: true (el alta lo elige).
   *
   * En edición va en false: el PUT no acepta `estado` desde HF-010 del pentest, así
   * que un select acá prometía algo que el backend descartaba. La transición se hace
   * con <CambiarEstadoProyecto />, que valida contra la matriz del backend.
   */
  mostrarEstado?: boolean
}

/** Valor del combobox para "sin plantilla". El form guarda "" en ese caso. */
const SIN_PLANTILLA = "__none__"

export function ProyectoForm({
  defaultValues,
  onSubmit,
  isPending,
  onCancel,
  mostrarClonado = false,
  mostrarEstado = true,
}: ProyectoFormProps) {
  const { data: clientesData, isLoading: loadingClientes } = useGetClientesSelect()
  const { data: proyectosData, isLoading: loadingProyectos } = useGetProyectosSelect()

  // Plantillas ofrecidas: solo proyectos de los equipos de administracion del usuario.
  //
  // Clonar un proyecto se lleva su configuracion -tareas, firmas, accesos- y esa
  // configuracion apunta al catalogo de SU equipo: desde otro equipo, el proyecto nuevo
  // naceria con tareas que referencian planillas que su gente no administra ni ve. El
  // backend lo valida igual; esto evita ofrecer lo que va a ser rechazado.
  //
  // AdminGlobal ve todas, y con la estructura de equipos apagada tampoco se acota nada.
  const hayEquipos = useFuncionalidadPlataforma(FUNCIONALIDAD.equiposAdministracion)
  const { data: misEquipos } = useGetMisEquipos(hayEquipos)

  const form = useForm<ProyectoFormInput, any, ProyectoFormValues>({
    resolver: zodResolver(proyectoSchema),
    defaultValues: {
      nombre: defaultValues?.nombre ?? "",
      codigo: defaultValues?.codigo ?? "",
      clienteId: defaultValues?.clienteId ?? "",
      contratistaId: defaultValues?.contratistaId ?? "",
      estado: defaultValues?.estado ?? 1,
      observaciones: defaultValues?.observaciones ?? "",
      apsTagProperties: defaultValues?.apsTagProperties ?? "",
      proyectoPlantillaId: "",
      clonar: {
        tareas: true,
        flags: true,
        firmas: true,
        acceso: true,
        estructura: false,
        funcionalidades: true,
      },
      piePlantillaIds: [],
    },
  })
  // Plantillas de PIE vigentes, para el módulo QA/QC. Solo en el alta.
  const piePlantillas = usePlantillas(true)

  const plantillaId = form.watch("proyectoPlantillaId")
  const hayPlantilla = !!plantillaId && plantillaId.length > 0
  const clonarFirmas = form.watch("clonar.firmas")
  const clonarAcceso = form.watch("clonar.acceso")
  const clonarTareas = form.watch("clonar.tareas")
  // Warning cuando se copian firmas (o overrides por tarea) sin acceso: los slots
  // van a pedir roles ("Supervisor", "Contratista") pero no habrá usuarios asignados
  // a esos roles → nadie podrá firmar hasta que un admin los asigne.
  const firmasSinAcceso = hayPlantilla && clonarFirmas && !clonarAcceso
  const proyectosLista = proyectosData?.data ?? []

  // Los que se pueden usar como plantilla, con el criterio de arriba.
  const plantillasPosibles = useMemo(() => {
    if (!hayEquipos || !misEquipos) return proyectosLista
    if (misEquipos.puedeElegirGlobales) return proyectosLista // AdminGlobal
    const mios = new Set(misEquipos.equipos.map((e) => e.id))
    return proyectosLista.filter((p) => p.equipoId && mios.has(p.equipoId))
  }, [proyectosLista, hayEquipos, misEquipos])

  // Con buscador: el padrón pasa los cientos en un tenant grande y un desplegable sin
  // búsqueda obliga a scrollear a ciegas. Mismo control que en los otros selects largos.
  const plantillaOptions: ComboboxOption[] = useMemo(
    () => [
      { value: SIN_PLANTILLA, label: "Ninguno" },
      ...plantillasPosibles.map((p) => ({
        value: p.id,
        // El cliente entra en el label para poder buscar por cualquiera de los dos.
        label: p.clienteNombre ? `${p.nombre} — ${p.clienteNombre}` : p.nombre,
      })),
    ],
    [plantillasPosibles],
  )

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-6">

        {/* Sección: Información general */}
        <div className="flex flex-col gap-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Información general
          </p>

          <FormField
            control={form.control}
            name="nombre"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nombre del proyecto</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Ej: Proyecto Sur 2025"
                    disabled={isPending}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="codigo"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Código</FormLabel>
                <FormControl>
                  {/* `value ?? ""` porque el campo es nullable y un Input con value=null
                      arranca no controlado: React avisa al primer tipeo. */}
                  <Input
                    placeholder="Ej: C-5064"
                    maxLength={20}
                    className="uppercase"
                    disabled={isPending}
                    {...field}
                    value={field.value ?? ""}
                  />
                </FormControl>
                <FormDescription>
                  Opcional. Es lo que se muestra en el selector de proyecto cuando la
                  pantalla es angosta, donde el nombre no entra. Se guarda en mayúsculas y
                  no lo puede repetir otro proyecto activo.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          {mostrarEstado && (
            <FormField
              control={form.control}
              name="estado"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Estado</FormLabel>
                  <Select
                    disabled={isPending}
                    onValueChange={(v) => v && field.onChange(parseInt(v, 10))}
                    value={String(field.value)}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccioná un estado">
                          {ESTADO_PROYECTO[field.value as keyof typeof ESTADO_PROYECTO] ?? "Seleccioná un estado"}
                        </SelectValue>
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {Object.entries(ESTADO_PROYECTO).map(([key, label]) => (
                        <SelectItem key={key} value={key}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          <FormField
            control={form.control}
            name="observaciones"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Observaciones</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Notas o comentarios del proyecto..."
                    disabled={isPending}
                    rows={3}
                    className="resize-none"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="apsTagProperties"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  Property names para matching de TAG (modelos APS)
                </FormLabel>
                <FormControl>
                  <Input
                    placeholder="AutoCad.Tag,CADWorx.Line Number,AutoCad.Line Number"
                    disabled={isPending}
                    value={field.value ?? ""}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    name={field.name}
                    ref={field.ref}
                  />
                </FormControl>
                <p className="text-xs text-muted-foreground">
                  CSV de property names del modelo NWD/RVT a probar como TAG, en orden
                  (primero con valor gana). Vacío = defaults Plant 3D. Podés filtrar por
                  patrón con <code>Prop~regex</code> — ej.{" "}
                  <code>Item.Name~^\d+-[A-Z]+-\d+$</code> matchea líneas «10-PF-4000» y
                  descarta contenedores/spools. <code>Item.Name</code> solo aplica a
                  nodos Group/Composite.
                </p>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Separator />

        {/* Sección: Partes involucradas */}
        <div className="flex flex-col gap-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Partes involucradas
          </p>

          <FormField
            control={form.control}
            name="clienteId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Cliente</FormLabel>
                <Select
                  disabled={isPending || loadingClientes}
                  onValueChange={(v) => v && field.onChange(v)}
                  value={field.value}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={loadingClientes ? "Cargando clientes..." : "Seleccioná un cliente"}>
                        {clientesData?.clientes.find((c) => c.id === field.value)?.nombre
                          ?? (loadingClientes ? "Cargando clientes..." : "Seleccioná un cliente")}
                      </SelectValue>
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {clientesData?.clientes.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="contratistaId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Contratista</FormLabel>
                <Select
                  disabled={isPending || loadingClientes}
                  onValueChange={(v) => v && field.onChange(v)}
                  value={field.value}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={loadingClientes ? "Cargando contratistas..." : "Seleccioná un contratista"}>
                        {clientesData?.contratistas.find((c) => c.id === field.value)?.nombre
                          ?? (loadingClientes ? "Cargando contratistas..." : "Seleccioná un contratista")}
                      </SelectValue>
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {clientesData?.contratistas.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {mostrarClonado && (
          <>
            <Separator />
            <div className="flex flex-col gap-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Heredar configuración (opcional)
              </p>

              <FormField
                control={form.control}
                name="proyectoPlantillaId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Proyecto plantilla</FormLabel>
                    <FormControl>
                      <Combobox
                        options={plantillaOptions}
                        value={field.value || SIN_PLANTILLA}
                        onChange={(v) => field.onChange(v === SIN_PLANTILLA ? "" : v)}
                        placeholder="Ninguno"
                        searchPlaceholder="Buscar proyecto…"
                        emptyMessage="Sin proyectos que coincidan"
                        disabled={isPending || loadingProyectos}
                      />
                    </FormControl>
                    {/* Solo si hay equipos y el usuario no es AdminGlobal: explica por qué la
                        lista es más corta que el padrón que ve en Proyectos. */}
                    {hayEquipos && misEquipos && !misEquipos.puedeElegirGlobales && (
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {plantillasPosibles.length === 0
                          ? "Ninguno de tus proyectos está asignado a un equipo de administración todavía, así que no hay configuración que heredar."
                          : "Solo se ofrecen proyectos de tu equipo: la configuración que se copia apunta a su catálogo de planillas."}
                      </p>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />

              {hayPlantilla && (
                <div className="space-y-2 rounded-md border bg-muted/30 p-3">
                  <p className="text-xs text-muted-foreground">
                    Elegí qué se copia del proyecto plantilla al nuevo:
                  </p>
                  <ClonarCheckbox name="tareas" label="Tareas" form={form} disabled={isPending} />
                  <ClonarCheckbox name="flags" label="Configuración general (permisos, niveles secuenciales)" form={form} disabled={isPending} />
                  <ClonarCheckbox name="firmas" label="Configuración de firmas" form={form} disabled={isPending} />
                  {/* Firmas es "todo lo de firmas": slots del proyecto + overrides
                      por tarea. Los overrides solo se copian si Tareas también está on. */}
                  {clonarFirmas && (
                    <p className="ml-6 text-[10px] text-muted-foreground italic">
                      Incluye los <em>overrides de firmas por tarea</em>
                      {clonarTareas ? "." : " (requiere también Tareas para que se copien)."}
                    </p>
                  )}
                  <ClonarCheckbox name="acceso" label="Acceso de usuarios" form={form} disabled={isPending} />
                  {firmasSinAcceso && (
                    <div className="ml-6 rounded-md border border-amber-200 bg-amber-50 px-2 py-1.5 text-[11px] text-amber-800">
                      Vas a copiar la config de firmas pero <strong>no</strong> el acceso
                      de usuarios. Los slots piden roles (ej. "Supervisor"), y sin
                      usuarios asignados a esos roles <strong>nadie podrá firmar</strong>{" "}
                      hasta que un admin los asigne desde el proyecto nuevo.
                    </div>
                  )}
                  <ClonarCheckbox name="funcionalidades" label="Funcionalidades (feature flags por proyecto)" form={form} disabled={isPending} />
                  <ClonarCheckbox name="estructura" label="Estructura (sistemas, subsistemas, elementos)" form={form} disabled={isPending} />
                </div>
              )}
            </div>

            {/* QA/QC: los PIE que va a usar el proyecto. Se copian de las plantillas vigentes
                del catálogo y, si hay alguno, el proyecto nace con el módulo QA/QC prendido. */}
            {(piePlantillas.data?.length ?? 0) > 0 && (
              <>
                <Separator />
                <FormField
                  control={form.control}
                  name="piePlantillaIds"
                  render={({ field }) => {
                    const elegidas = field.value ?? []
                    return (
                      <FormItem>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Planes de Inspección y Ensayo (QA/QC)
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Elegí los PIE que va a usar el proyecto. Cada uno se copia de su plantilla y después se ajusta en el proyecto.
                        </p>
                        <div className="grid gap-1.5 sm:grid-cols-2">
                          {piePlantillas.data!.map((p) => (
                            <label key={p.id} className="flex items-start gap-2 rounded-md border px-2 py-1.5 text-sm cursor-pointer hover:bg-muted/40">
                              <input
                                type="checkbox"
                                className="mt-0.5 h-4 w-4 accent-blue-600"
                                disabled={isPending}
                                checked={elegidas.includes(p.id)}
                                onChange={(e) => field.onChange(e.target.checked ? [...elegidas, p.id] : elegidas.filter((x) => x !== p.id))}
                              />
                              <span>
                                <span className="font-medium">{p.disciplina ?? p.nombre}</span>
                                <span className="block text-[11px] text-muted-foreground">{p.codigo} · rev. {p.revision} · {p.puntos} puntos</span>
                              </span>
                            </label>
                          ))}
                        </div>
                        <FormMessage />
                      </FormItem>
                    )
                  }}
                />
              </>
            )}
          </>
        )}

        {/* Botones */}
        <div className="flex gap-3 pt-2">
          <Button type="submit" disabled={isPending} className="flex-1 bg-blue-900 hover:bg-blue-800">
            {isPending ? "Guardando..." : "Guardar"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isPending}
            className="flex-1"
          >
            Cancelar
          </Button>
        </div>

      </form>
    </Form>
  )
}

interface ClonarCheckboxProps {
  name: "tareas" | "flags" | "firmas" | "acceso" | "estructura" | "funcionalidades"
  label: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  form: any
  disabled?: boolean
}

function ClonarCheckbox({ name, label, form, disabled }: ClonarCheckboxProps) {
  return (
    <FormField
      control={form.control}
      name={`clonar.${name}`}
      render={({ field }) => (
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={field.value ?? false}
            onChange={(e) => field.onChange(e.target.checked)}
            disabled={disabled}
            className="h-4 w-4 rounded border-gray-300"
          />
          <span>{label}</span>
        </label>
      )}
    />
  )
}
