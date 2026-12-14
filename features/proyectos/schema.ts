import { z } from "zod"

export const proyectoClonOptionsSchema = z.object({
  tareas: z.boolean().default(true),
  flags: z.boolean().default(true),
  firmas: z.boolean().default(true),
  acceso: z.boolean().default(true),
  estructura: z.boolean().default(false),
  funcionalidades: z.boolean().default(true),
})

export const proyectoSchema = z.object({
  nombre: z.string().min(1, "El nombre es requerido").max(200),
  // Código corto que se muestra donde el nombre no entra (el chip del navbar en celular).
  // Opcional — vacío significa "sin código" y el backend lo guarda como null. El tope de
  // 20 es el de la columna; la unicidad la valida el backend, acá no se puede saber.
  codigo: z.string().max(20, "Máximo 20 caracteres").optional().nullable(),
  clienteId: z.string().min(1, "El cliente es requerido"),
  contratistaId: z.string().min(1, "El contratista es requerido"),
  estado: z.number().int().min(1).max(7),
  observaciones: z.string().min(1, "Las observaciones son requeridas").max(500),
  // CSV de property names para el matching de TAG en archivos NWD/RVT importados.
  // Opcional — si está vacío, el extractor usa los defaults Plant 3D.
  apsTagProperties: z.string().max(500).optional().nullable(),
  proyectoPlantillaId: z.string().optional(),
  clonar: proyectoClonOptionsSchema.optional(),
  // Plantillas de PIE (QA/QC) que el proyecto va a usar: se copian al crearlo.
  piePlantillaIds: z.array(z.string()).optional(),
})

export type ProyectoFormInput = z.input<typeof proyectoSchema>
export type ProyectoFormValues = z.output<typeof proyectoSchema>
export type ProyectoClonOptions = z.output<typeof proyectoClonOptionsSchema>
