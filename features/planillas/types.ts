/** Referencia mínima a una colección de planillas (PlanillaGrupo en el backend) — para los chips del listado. */
export interface PlanillaGrupoSimple {
  id: string
  nombre: string
}

/** Orientación del PDF de la planilla: 0 = Vertical, 1 = Horizontal (apaisado). */
export type OrientacionPdf = 0 | 1

/** Preset de márgenes de página. 0 = Normal (default), 1 = Estrecho, 2 = UltraEstrecho. */
export type MargenPagina = 0 | 1 | 2

export interface Planilla {
  id: string
  codigo?: string
  nombre: string
  descripcion?: string
  observaciones?: string
  nombreArchivoId?: string
  version?: string
  requiereFirma: boolean
  permiteAdjuntos: boolean
  generaPdfFinal: boolean
  orientacionPdf: OrientacionPdf
  /** Reduce paddings verticales y tamaños en el PDF para caber en 1 hoja. */
  modoCompacto: boolean
  margenPagina: MargenPagina
  /** Especialidad opcional. Null = genérica (aparece al filtrar por cualquier especialidad). */
  especialidadId?: string | null
  especialidadNombre?: string | null
  especialidadCodigo?: string | null
  especialidadColor?: string | null
  /** True = candidata al select "Planilla del encabezado" del ElementoTipo sintético. */
  esEncabezadoTG?: boolean
  /**
   * La planilla es una carátula: el PDF imprime en grande que el respaldo va adjunto, y
   * lista los archivos adjuntos del registro. No hay que diseñar nada.
   */
  esCaratula?: boolean
  /** Texto del bloque de carátula. Vacío = la leyenda del sistema. */
  caratulaTexto?: string | null
  /** No se puede completar el registro sin al menos un adjunto. */
  exigeDocumentacionAdjunta?: boolean
  /**
   * Grupos a los que pertenece la planilla (M:N). Vacío = planilla sin grupo
   * (comodín, visible en todos los proyectos). Se muestra como chips en el
   * listado de config y se usa como filtro.
   */
  grupos?: PlanillaGrupoSimple[]
  /**
   * Equipo de administración dueño. Null = global: la ve y la usa todo el mundo, la
   * administra AdminGlobal. Es el eje "de quién es", distinto de `grupos`, que es "de qué
   * tipo es". Ver Siprecom.Server.Api/Docs/PLAN-EQUIPOS-ADMINISTRACION-PLANILLAS.md.
   */
  equipoId?: string | null
  equipoNombre?: string | null
  /**
   * Si QUIEN pidió la lista puede editar esta planilla. Lo resuelve el backend —el front no
   * sabe a qué equipos pertenece el usuario— y con eso la pantalla deshabilita las acciones
   * en vez de dejar que el error aparezca al guardar.
   */
  puedeEditar?: boolean
  /**
   * Cuántas Tareas activas la usan. En 0 no se usa en ninguna parte y es candidata a
   * borrar. **Sólo lo manda el listado de administración** — en los selects viene 0,
   * porque contarlo cuesta una query y ahí nadie lo mira.
   */
  cantidadTareas?: number
  /** Cuándo se marcó como revisada. Null = pendiente. */
  revisadaEn?: string | null
  revisadaPorNombre?: string | null
  /**
   * Tiene tilde pero la planilla, un campo o una sección cambió después. Para el filtro
   * cuenta como pendiente. Sólo lo calcula el listado de administración y el GET por id.
   */
  modificadaDespuesDeRevisar?: boolean
  createdByNombre?: string
  updatedByNombre?: string
  createdAt: string
  updatedAt: string
}

export interface PlanillaSeccion {
  id: string
  planillaId: string
  nombre: string
  /** Nombre alternativo opcional (traducción/aclaración). Se renderiza debajo del título en PDF. */
  nombreAlt?: string | null
  descripcion?: string
  orden: number
  /** Si es false, el header de la sección no se dibuja en el PDF. Default true. */
  mostrarTitulo?: boolean
  /** Título centrado dentro de su banda. Default false. */
  centrado?: boolean
  /** Color de la banda del título. 0 = estilo histórico (texto + línea). */
  colorFondo?: ColorFondo
  /** La sección arranca en una hoja nueva del PDF. Default false. */
  saltoPaginaAntes?: boolean
}

export interface CampoOpcion {
  id: string
  campoId: string
  valor: string
  etiqueta: string
  orden: number
  /** Marca la opción como valor por defecto del campo (sólo una por campo). */
  esDefault?: boolean
}

// 6 = Firma y 7 = Adjunto fueron eliminados como tipos de campo. Se gestionan a nivel registro:
//   - Firmas: ProyectosFirmasConfig + RegistroFirma.
//   - Adjuntos: flags Proyecto.PermiteAdjuntos / Planilla.PermiteAdjuntos + RegistroArchivo.
// 11 = Checklist se agregó como tipo propio (antes era Lista + renderMode=Checklist).
// 13 = Espacio: bloque vacío display-only (alto en mm). Es LAYOUT, no dato — igual que
//      8 (Imagen) y 10 (Label), queda fuera de los valores del registro. El croquis
//      DIGITAL (que sí persiste una imagen) irá como tipo propio, no como flag de éste.
export type CampoTipoDato = 1 | 2 | 3 | 4 | 5 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16

export const CAMPO_TIPO_DATO: Record<CampoTipoDato, string> = {
  1: "Texto",
  2: "Número",
  3: "Fecha",
  4: "Boolean",
  5: "Lista",
  8: "Imagen",
  9: "Tabla",
  10: "Label",
  11: "Checklist",
  12: "Texto multilínea",
  13: "Espacio en blanco",
  14: "Croquis (dibujo)",
  15: "Nota (texto fijo)",
  16: "Leyenda de códigos",
}

/**
 * Entradas de `CAMPO_TIPO_DATO` ordenadas alfabéticamente por label (locale es).
 * Usar en los select/filter del UI para que el listado sea navegable sin memorizar
 * el orden histórico del enum. Case-insensitive por `sensitivity: "base"`.
 */
export const CAMPO_TIPO_DATO_ENTRIES_SORTED: Array<[string, string]> =
  (Object.entries(CAMPO_TIPO_DATO) as Array<[string, string]>).sort(
    ([, labelA], [, labelB]) =>
      labelA.localeCompare(labelB, "es", { sensitivity: "base" }),
  )

// Nota histórica: existió un sentinel `TIPO_UI_CHECKLIST=501` con helpers
// `toTipoUi/fromTipoUi` para presentar Checklist como opción visual del picker
// mientras el modelo era Lista+renderMode. Ese shim se removió cuando
// Checklist pasó a ser un tipo propio (CampoTipoDato=11) — la migración
// EF `AddCampoChecklistTipo` promovió el modelo, y la UI ahora usa el enum
// directo sin abstracción intermedia.

/** Alineación horizontal del texto de un campo Label. 0=Izquierda, 1=Centro, 2=Derecha. */
export type AlineacionTexto = 0 | 1 | 2

/**
 * Tamaño de letra de un texto fijo (Label / Nota). 0 Normal, 1 Grande, 2 Título,
 * 3 Pequeño.
 *
 * Pequeño es el último número aunque sea el primero de la escala: el valor se guarda
 * en la base y viaja en los JSON de export, así que renumerar habría reinterpretado
 * lo ya cargado. El orden para mostrarlo está en TAMANO_TEXTO_ORDEN.
 */
export type TamanoTexto = 0 | 1 | 2 | 3

export const TAMANO_TEXTO_LABEL: Record<TamanoTexto, string> = {
  0: "Normal",
  1: "Grande",
  2: "Título",
  3: "Pequeño",
}

/**
 * De menor a mayor, para los selectores. El orden numérico del enum es el de
 * incorporación, no el de tamaño (ver TamanoTexto), así que iterar el Record con
 * Object.entries dejaría "Pequeño" después de "Título".
 */
export const TAMANO_TEXTO_ORDEN: TamanoTexto[] = [3, 0, 1, 2]

/**
 * Puntos de cada preset. Es la misma tabla que TamanoTextoExt.EnPuntos del backend: el PDF
 * y la vista web tienen que medir igual, o el diseñador miente sobre lo que se va a imprimir.
 */
export const TAMANO_TEXTO_PT: Record<TamanoTexto, number> = {
  0: 9,
  1: 13,
  2: 20,
  3: 7.5,
}

/**
 * El mismo preset, en clases de Tailwind, para la vista web (diseñador y carga digital).
 * No son los puntos del PDF: la pantalla parte de text-sm (14px) donde el PDF parte de 9pt,
 * así que lo que se mantiene es la proporción, no el número.
 */
export const TAMANO_TEXTO_CLASS: Record<TamanoTexto, string> = {
  0: "text-sm",
  1: "text-xl",
  2: "text-3xl",
  3: "text-xs",
}

export const ALINEACION_TEXTO_LABEL: Record<AlineacionTexto, string> = {
  0: "Izquierda",
  1: "Centro",
  2: "Derecha",
}

/**
 * Color de fondo de un bloque (Label / Nota / Espacio) y de la banda de título de una
 * sección. 0 Ninguno, 1 Gris, 2 Celeste, 3 Amarillo, 4 Verde.
 *
 * Reemplaza al booleano `fondoGris`, que sólo podía gris. Es la misma tabla que el enum
 * ColorFondo del backend.
 */
export type ColorFondo = 0 | 1 | 2 | 3 | 4

export const COLOR_FONDO_LABEL: Record<ColorFondo, string> = {
  0: "Sin fondo",
  1: "Gris",
  2: "Celeste",
  3: "Amarillo",
  4: "Verde",
}

/**
 * Hex de cada preset: los mismos valores que `ColorFondoExt.Hex` del backend, para que
 * el diseñador no mienta sobre el color que va a salir impreso. Se usan como estilo
 * inline y no como clase de Tailwind justamente por eso — una clase `bg-blue-50` sería
 * otro color que el del PDF.
 */
export const COLOR_FONDO_HEX: Record<ColorFondo, string | undefined> = {
  0: undefined,
  1: "#EEEEEE",
  2: "#DBEEF4",
  3: "#FEF3C7",
  4: "#DCFCE7",
}

/** Columna de un campo Tabla (tipoDato === 9). Encabezado definido al diseñar la planilla. */
export interface CampoTablaColumna {
  id: string
  campoId: string
  encabezado: string
  orden: number
  /** True si es la columna de etiquetas (primera columna read-only de una tabla matriz). */
  esColumnaEtiqueta: boolean
  /**
   * Peso relativo del ancho (1..12). El ancho real es `ancho / suma(anchos)`, así que
   * no hay total que cuadrar: agregar o quitar columnas reacomoda el resto solo.
   * Default 2 (3 en la columna de etiquetas). Ver docstring de la entity.
   */
  ancho: number
  /**
   * Header agrupador opcional. Columnas consecutivas con el mismo `grupo` se
   * dibujan bajo una fila extra de encabezado en PDF y en el input web
   * (colspan). Null / vacío = columna sin agrupar. Ver docstring de la entity.
   */
  grupo?: string | null
  /**
   * Unidad opcional (ej: "bar", "°C"). Se muestra en gris al lado de cada celda
   * editable, en el PDF y en la carga digital. No se guarda con el valor. No aplica
   * a la columna de etiquetas.
   */
  unidad?: string | null
}

/** Fila predefinida de un campo Tabla matriz. Su presencia convierte la tabla en "matriz" (filas fijas). */
export interface CampoTablaFila {
  id: string
  campoId: string
  /** Rótulo de la fila. Vacío a propósito = renglón en blanco, para escribir entre filas rotuladas. */
  etiquetaFila: string
  /**
   * Texto fijo por celda, indexado por POSICIÓN de columna — todas las columnas, incluida la
   * de etiquetas, cuya posición queda sin usar. OJO: NO es el mismo índice que el ValorJson
   * del registro, que cuenta sólo las editables. Si fueran el mismo, destildar "columna de
   * etiquetas" correría todos los textos un lugar.
   * null / "" en una posición = celda para completar. Lista vacía = fila sin nada precargado.
   * Es definición de la planilla: esas celdas se dibujan de solo lectura.
   */
  celdasPrecargadas?: (string | null)[]
  orden: number
}

/** Opciones predefinidas de tamaño en grilla 12. -1 = personalizado (input numérico). */
export const CAMPO_TAMANO_OPCIONES = [
  { label: "Completo (12)", value: 12 },
  { label: "Ancho (10)", value: 10 },
  { label: "Tres cuartos (9)", value: 9 },
  { label: "Dos tercios (8)", value: 8 },
  { label: "Medio (6)", value: 6 },
  { label: "Tercio (4)", value: 4 },
  { label: "Cuarto (3)", value: 3 },
  { label: "Sexto (2)", value: 2 },
  { label: "Personalizado", value: -1 },
] as const

export const CAMPO_TAMANO_DEFAULT = 6

/** Cómo se renderiza un campo Lista en formularios y PDFs. Otros tipos lo ignoran. */
export type CampoListaRenderMode = 0 | 1 | 2 | 3

export const CAMPO_LISTA_RENDER_MODE = {
  Auto: 0,
  Inline: 1,
  Dropdown: 2,
  Checklist: 3,
} as const

/**
 * Labels de los render modes. Nota: `Auto` (0) queda deprecado — no se ofrece
 * más en el picker (`CAMPO_LISTA_RENDER_MODE_OPCIONES`), pero se conserva acá
 * porque campos viejos guardados con 0 siguen mostrando algo razonable en
 * detalles. El backend normaliza 0 → 1 al guardar (ver PlanillaService).
 */
export const CAMPO_LISTA_RENDER_MODE_LABEL: Record<CampoListaRenderMode, string> = {
  0: "Automático (legacy)",
  1: "Inline (opciones visibles separadas)",
  2: "Desplegable (select)",
  3: "Checklist (tabla agrupada con columnas)",
}

/**
 * Opciones a ofrecer en los selects de render mode para campos tipo Lista (5).
 * Sin `Auto` (0): la elección automática nunca resolvía Checklist y confundía.
 * Sin `Checklist` (3): fue promovido a su propio tipo `CampoTipoDato.Checklist=11`.
 */
export const CAMPO_LISTA_RENDER_MODE_OPCIONES: Array<{ value: CampoListaRenderMode; label: string }> = [
  { value: 1, label: "Inline (opciones visibles separadas)" },
  { value: 2, label: "Desplegable (select)" },
]

export interface PlanillaCampoDetalle {
  id: string
  planillaId: string
  planillaSeccionId?: string
  planillaSeccionNombre?: string
  campoId: string
  campoCodigo?: string
  campoEtiqueta?: string
  /** Etiqueta alternativa opcional (traducción/comentario) heredada del Campo global. */
  campoEtiquetaAlt?: string
  campoTipoDato: CampoTipoDato
  campoTipoDatoNombre?: string
  campoUnidad?: string
  /** URL del blob con la imagen (vive en el Campo global). Solo si tipoDato === 8. */
  campoImagenUrl?: string
  orden: number
  esObligatorio: boolean
  visible: boolean
  soloLectura: boolean
  valorDefault?: string
  /** Solo aplica cuando campoTipoDato === 5 (Lista). Default Auto. */
  renderMode: CampoListaRenderMode
  /** Ancho en grilla 12 (1-12). Default 4. */
  tamano: number
  /** Layout vertical: etiqueta centrada arriba, valor/línea abajo. Default false (layout horizontal 4:6). */
  etiquetaArriba?: boolean
  /** Alineación de la etiqueta (0=Izq, 1=Centro, 2=Der). Default 0. */
  alineacionEtiqueta?: AlineacionTexto
  opciones: CampoOpcion[]
  /** Solo aplica cuando campoTipoDato === 9 (Tabla). Filas efectivas para tabla dinámica. */
  numeroFilas?: number
  /** Columnas definidas (solo Tabla). Vacío para otros tipos. */
  columnas?: CampoTablaColumna[]
  /** Filas predefinidas (solo Tabla matriz). Vacío si es dinámica o no es Tabla. */
  filas?: CampoTablaFila[]
  /**
   * Estilo de Label YA RESUELTO: el override de esta planilla si lo hay, y si no el
   * default del catálogo. El prefijo `campo` quedó de cuando el valor venía siempre del
   * Campo global. Solo si campoTipoDato === 10.
   */
  campoNegrita?: boolean
  campoConBorde?: boolean
  /** Color de fondo EFECTIVO del bloque (override o catálogo). */
  campoColorFondo?: ColorFondo
  /**
   * DERIVADO de `campoColorFondo` (true cuando es Gris). Lo publica el backend sólo
   * para la app mobile instalada; en la web usar `campoColorFondo`.
   */
  campoFondoGris?: boolean
  /** Itálica EFECTIVA del texto fijo (override o catálogo). */
  campoItalica?: boolean
  campoAlineacion?: AlineacionTexto
  campoSinPadding?: boolean
  campoSinMargen?: boolean
  /** Lado EFECTIVO de la casilla de un Boolean con marca: true = a la derecha. */
  campoMarcaDerecha?: boolean
  /** Tamaño de letra EFECTIVO del texto fijo (override o catálogo). */
  campoTamanoTexto?: TamanoTexto
  /** Filas efectivas del área de texto. Solo si campoTipoDato === 12 (TextoArea). Default 3. */
  campoNumeroLineas?: number
  /** Alto efectivo en mm. Solo si campoTipoDato === 13 (Espacio). Default 20. */
  campoAltoMm?: number
  /** Texto fijo multilínea (Campo global). Solo si campoTipoDato === 15 (Nota). */
  campoTextoLargo?: string | null
  /**
   * Solo si campoTipoDato === 4 (Boolean): se presenta como casilla de marca (X / vacío)
   * en vez de Sí/No. Vive en el Campo global. El valor persistido sigue siendo booleano.
   */
  campoMostrarComoMarca?: boolean

  /**
   * Equipo dueño del CAMPO del catálogo (no de la planilla). Null = global.
   *
   * Son dos cosas distintas: una planilla de tu equipo puede usar campos globales, y son
   * justo ésos los que no podés editar. Por eso el diseñador necesita este dato para
   * ofrecer apropiarse del campo en vez de dejar que la escritura falle.
   */
  campoEquipoId?: string | null
  campoEquipoNombre?: string | null
  /** Si quien mira puede editar el Campo del catálogo. Lo resuelve el backend. */
  campoPuedeEditar?: boolean

  /**
   * Overrides crudos de esta planilla: null/undefined = heredado del catálogo.
   *
   * Van además de los `campo*` resueltos de arriba porque contestan otra pregunta: no
   * qué dibujar, sino si el valor está pisado acá. Es lo que deja marcar "formato
   * propio en esta planilla" y ofrecer volver a heredar.
   */
  etiquetaAltOverride?: string | null
  numeroLineasOverride?: number | null
  altoMmOverride?: number | null
  negritaOverride?: boolean | null
  conBordeOverride?: boolean | null
  colorFondoOverride?: ColorFondo | null
  italicaOverride?: boolean | null
  alineacionLabelOverride?: AlineacionTexto | null
  sinPaddingOverride?: boolean | null
  sinMargenOverride?: boolean | null
  tamanoTextoOverride?: TamanoTexto | null
  marcaDerechaOverride?: boolean | null
}

export interface PlanillaEstructura {
  planilla: Planilla
  secciones: PlanillaSeccion[]
  campos: PlanillaCampoDetalle[]
}

export interface PlanillaCreateInput {
  codigo?: string
  nombre: string
  descripcion?: string
  observaciones?: string
  version?: string
  requiereFirma?: boolean
  permiteAdjuntos?: boolean
  generaPdfFinal?: boolean
  orientacionPdf?: OrientacionPdf
  modoCompacto?: boolean
  margenPagina?: MargenPagina
  especialidadId?: string | null
  esEncabezadoTG?: boolean
  /**
   * La planilla es una carátula: el PDF imprime en grande que el respaldo va adjunto, y
   * lista los archivos adjuntos del registro. No hay que diseñar nada.
   */
  esCaratula?: boolean
  /** Texto del bloque de carátula. Vacío = la leyenda del sistema. */
  caratulaTexto?: string | null
  /** No se puede completar el registro sin al menos un adjunto. */
  exigeDocumentacionAdjunta?: boolean
}

export interface PlanillaUpdateInput {
  id: string
  codigo?: string
  nombre: string
  descripcion?: string
  observaciones?: string
  version?: string
  requiereFirma?: boolean
  permiteAdjuntos?: boolean
  generaPdfFinal?: boolean
  orientacionPdf?: OrientacionPdf
  modoCompacto?: boolean
  margenPagina?: MargenPagina
  especialidadId?: string | null
  esEncabezadoTG?: boolean
  /**
   * La planilla es una carátula: el PDF imprime en grande que el respaldo va adjunto, y
   * lista los archivos adjuntos del registro. No hay que diseñar nada.
   */
  esCaratula?: boolean
  /** Texto del bloque de carátula. Vacío = la leyenda del sistema. */
  caratulaTexto?: string | null
  /** No se puede completar el registro sin al menos un adjunto. */
  exigeDocumentacionAdjunta?: boolean
}

export interface PlanillaSeccionCreateInput {
  planillaId: string
  nombre: string
  nombreAlt?: string | null
  descripcion?: string
  orden: number
  mostrarTitulo?: boolean
  /** Título centrado dentro de su banda. Default false. */
  centrado?: boolean
  /** Color de la banda del título. 0 = estilo histórico (texto + línea). */
  colorFondo?: ColorFondo
  /** La sección arranca en una hoja nueva del PDF. Default false. */
  saltoPaginaAntes?: boolean
}

export interface PlanillaSeccionUpdateInput {
  id: string
  planillaId: string
  nombre: string
  nombreAlt?: string | null
  descripcion?: string
  orden: number
  mostrarTitulo?: boolean
  /** Título centrado dentro de su banda. Default false. */
  centrado?: boolean
  /** Color de la banda del título. 0 = estilo histórico (texto + línea). */
  colorFondo?: ColorFondo
  /** La sección arranca en una hoja nueva del PDF. Default false. */
  saltoPaginaAntes?: boolean
}

export interface PlanillaCampoCreateInput {
  planillaId: string
  campoId: string
  planillaSeccionId?: string
  orden: number
  esObligatorio: boolean
  visible: boolean
  soloLectura: boolean
  valorDefault?: string
  renderMode?: CampoListaRenderMode
  tamano?: number
  /** Override de filas para Tabla dinámica (null = usa Campo.numeroFilas). */
  numeroFilas?: number | null
  /** Layout vertical (etiqueta arriba). Default false. */
  etiquetaArriba?: boolean
  /** Alineación de la etiqueta (0=Izq, 1=Centro, 2=Der). Default 0. */
  alineacionEtiqueta?: AlineacionTexto

  /**
   * Overrides de presentación de ESTA planilla. null = heredar del Campo del catálogo.
   *
   * El PUT reemplaza la fila entera, así que todo update tiene que reenviarlos — si no,
   * el que no se manda vuelve a null y la planilla pierde su formato propio. De eso se
   * encarga `buildUpdatePayload` en campo-card.
   */
  etiquetaAlt?: string | null
  numeroLineas?: number | null
  altoMm?: number | null
  negrita?: boolean | null
  conBorde?: boolean | null
  colorFondo?: ColorFondo | null
  italica?: boolean | null
  /** Alineación del texto de un Label — distinta de `alineacionEtiqueta`. */
  alineacionLabel?: AlineacionTexto | null
  sinPadding?: boolean | null
  sinMargen?: boolean | null
  /** Override del tamaño de letra del texto fijo. null = hereda del catálogo. */
  tamanoTexto?: TamanoTexto | null
  /** Override del lado de la casilla de un Boolean con marca. null = hereda. */
  marcaDerecha?: boolean | null
}

export interface PlanillaCampoUpdateInput {
  id: string
  planillaId: string
  campoId: string
  planillaSeccionId?: string
  orden: number
  esObligatorio: boolean
  visible: boolean
  soloLectura: boolean
  valorDefault?: string
  renderMode?: CampoListaRenderMode
  tamano?: number
  /** Override de filas para Tabla dinámica (null = usa Campo.numeroFilas). */
  numeroFilas?: number | null
  /** Layout vertical (etiqueta arriba). Default false. */
  etiquetaArriba?: boolean
  /** Alineación de la etiqueta (0=Izq, 1=Centro, 2=Der). Default 0. */
  alineacionEtiqueta?: AlineacionTexto

  /**
   * Overrides de presentación de ESTA planilla. null = heredar del Campo del catálogo.
   *
   * El PUT reemplaza la fila entera, así que todo update tiene que reenviarlos — si no,
   * el que no se manda vuelve a null y la planilla pierde su formato propio. De eso se
   * encarga `buildUpdatePayload` en campo-card.
   */
  etiquetaAlt?: string | null
  numeroLineas?: number | null
  altoMm?: number | null
  negrita?: boolean | null
  conBorde?: boolean | null
  colorFondo?: ColorFondo | null
  italica?: boolean | null
  /** Alineación del texto de un Label — distinta de `alineacionEtiqueta`. */
  alineacionLabel?: AlineacionTexto | null
  sinPadding?: boolean | null
  sinMargen?: boolean | null
  /** Override del tamaño de letra del texto fijo. null = hereda del catálogo. */
  tamanoTexto?: TamanoTexto | null
  /** Override del lado de la casilla de un Boolean con marca. null = hereda. */
  marcaDerecha?: boolean | null
}
