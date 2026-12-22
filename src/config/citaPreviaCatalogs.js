// frontend/src/config/citaPreviaCatalogs.js
// Sort_GESCA → Cita previa: catalogs and rules shared by the register page
// (SortGes.js) and the list (SortGesList.js → Att. Previa).
// Each sub-tab (Iniciales, Tratamiento previo, Prepa/Transfer, Pre Natal,
// Materno Fetal) has a "Citas" block and a "Laboratorios" block.
// Values are stored as short keys; labels can be edited here freely.

export const CITA_TIPOS = {
  cita:        { label: 'Citas',        singular: 'cita' },
  laboratorio: { label: 'Laboratorios', singular: 'laboratorio' },
};

// ── Incidencia categories — what the tables show ─────────────────────────────
export const INCIDENCIA_CATEGORIAS = {
  si_tratable:      { label: 'Si tratable',      color: 'success' },
  posible_descarte: { label: 'Posible descarte', color: 'danger'  },
};

// ── Motivos ──────────────────────────────────────────────────────────────────
// Citas — Iniciales: exactly these 3 citas, one of each (no Laboratorios block).
// The first two keep the keys of the old list, so citas already saved keep their motivo.
export const MOTIVOS_CITAS_INICIALES = [
  { value: 'valoracion_medica',     label: 'Cita de Valoración Inicial' },
  { value: 'cita_laboratorios',     label: 'Laboratorio de Análisis Clínicos' },
  { value: 'cultivos_laboratorios', label: 'Cultivos de Laboratorios' },
];
// Citas — Consultas / Tratamiento previo. "Otro (especificar)" opens a text box (motivo_otro).
export const MOTIVO_OTRO_ESPECIFICAR = 'otro_especificar';
const MOTIVOS_CITAS_TRATAMIENTO_PREVIO = [
  { value: 'ginecologia_general', label: 'Ginecología General' },
  { value: 'nutricion',           label: 'Nutrición' },
  { value: 'endocrinologia',      label: 'Endocrinología' },
  { value: 'gastroenterologia',   label: 'Gastroenterología' },
  { value: 'urologia',            label: 'Urología' },
  { value: MOTIVO_OTRO_ESPECIFICAR, label: 'Otro (especificar)' },
];
// Most citas the Citas block of each sub-tab accepts (no entry = no limit)
export const MAX_CITAS_POR_SUBTAB = { tratamiento_previo: 15, prepa_transfer: 7 };

// ── Prepa/Transfer ───────────────────────────────────────────────────────────
// Each cita of its Citas block is a "Preparación" (Tipo de cita fixed), with its
// number (auto 1, 2, 3… but editable), Clínica, up to MAX_CITAS_CONTROL
// "Citas de control" and its own Transferencia.
export const TIPO_CITA_PREPARACION = 'preparacion';
export const esPreparacion = (subTab, tipo) => subTab === 'prepa_transfer' && tipo !== 'laboratorio';
export const MAX_CITAS_CONTROL = 5;
// Reagendas allowed in total among all the citas de control of one preparación
export const MAX_REAGENDAS_CONTROL = 3;
export const CLINICAS_PREPA = ['Kiromedic', 'Eligen', 'Fertihaus'];

export const TRANSFER_EMPTY = { fecha: '', whatsapp: false, estado: '', historial: [] };

// ── Transferencia register (opened by "Confirmar Transfer" of a Preparación) ──
// A cita of Prepa/Transfer with tipo_cita 'transferencia' and preparacion_id;
// it keeps the transfer date, Dr tratante, Clínica and these 5 pruebas.
export const TIPO_CITA_TRANSFERENCIA = 'transferencia';
export const PRUEBAS_TRANSFER = [
  { key: 'casera',          label: 'Fecha Prueba Casera',
    resultados: [{ value: 'positivo', label: 'Positivo', color: '#5cc46a' }, { value: 'negativo', label: 'Negativo', color: '#6c757d' }] },
  { key: 'beta',            label: 'Fecha Prueba BETA',
    resultados: [{ value: 'positivo', label: 'Positivo', color: '#5cc46a' }, { value: 'negativo', label: 'Negativo', color: '#6c757d' }] },
  { key: 'repeticion_beta', label: 'Fecha Repetición BETA',
    resultados: [{ value: 'confirma', label: 'Confirma', color: '#c77ddb' }, { value: 'anula', label: 'Anula', color: '#f0954a' }] },
  { key: 'saco',            label: 'Fecha Saco Gestacional',
    resultados: [{ value: 'presente', label: 'Presente', color: '#29a8f0' }, { value: 'ausente', label: 'Ausente', color: '#8a9a6a' }] },
  { key: 'latido',          label: 'Fecha Latido Corazón',
    resultados: [{ value: 'presente', label: 'Presente', color: '#29a8f0' }, { value: 'ausente', label: 'Ausente', color: '#8a9a6a' }] },
];
// Result of a prueba: positive (Positivo / Confirma / Presente) unlocks the next
// prueba; negative (Negativo / Anula / Ausente) unlocks the ACCIONES_PRUEBA and
// ends the sequence (the following pruebas are hidden).
export const RESULTADOS_POSITIVOS = ['positivo', 'confirma', 'presente'];
export const esResultadoPositivo = (v) => RESULTADOS_POSITIVOS.includes(v);
export const esResultadoNegativo = (v) => !!v && !RESULTADOS_POSITIVOS.includes(v);
export const ACCIONES_PRUEBA = [
  { value: 'aco',      label: 'Enviar a ACO',      color: '#e53935' },
  { value: 'sin_aco',  label: 'Finalizar sin ACO', color: '#222222' },
  { value: 'descarte', label: 'Enviar Descarte',   color: '#e53935' },
];
export const PRUEBA_EMPTY = { fecha: '', whatsapp: false, completada: false, resultado: '', accion: '', pdf_url: '', historial: [] };
export const parsePruebas = (v) => {
  const o = typeof v === 'string' ? (() => { try { return JSON.parse(v); } catch { return null; } })() : v;
  const out = {};
  PRUEBAS_TRANSFER.forEach(p => {
    const x = o && typeof o === 'object' ? o[p.key] : null;
    out[p.key] = { ...PRUEBA_EMPTY, ...(x || {}), historial: Array.isArray(x?.historial) ? x.historial : [] };
  });
  return out;
};
/** Status of a Transferencia register, from its pruebas (last one that has something wins) */
export const computeTransferRegistroStatus = (pruebas = {}) => {
  const accion = PRUEBAS_TRANSFER.map(p => pruebas[p.key]?.accion).filter(Boolean).pop();
  if (accion === 'descarte') return { label: 'Enviada a descarte', color: '#e53935' };
  if (accion === 'aco')      return { label: 'Enviada a ACO', color: '#198754' };
  if (accion === 'sin_aco')  return { label: 'Finalizada sin ACO', color: '#222222' };
  const conResultado = [...PRUEBAS_TRANSFER].reverse().find(p => pruebas[p.key]?.resultado);
  if (conResultado) {
    const r = conResultado.resultados.find(x => x.value === pruebas[conResultado.key].resultado);
    return { label: `${conResultado.label.replace('Fecha ', '')}: ${r?.label || ''}`, color: r?.color || '#6c757d' };
  }
  return { label: 'En curso', color: '#7a72b0' };
};
export const parseTransferencia = (v) => {
  if (!v) return { ...TRANSFER_EMPTY };
  const o = typeof v === 'string' ? (() => { try { return JSON.parse(v); } catch { return null; } })() : v;
  if (!o || typeof o !== 'object') return { ...TRANSFER_EMPTY };
  return { ...TRANSFER_EMPTY, ...o, historial: Array.isArray(o.historial) ? o.historial : [] };
};
/** Transferencia status: Transfer confirmada / Transfer anulada / Revisar / Confirmada / Reagendada / Programada / Programar */
export const computeTransferStatus = (t = {}) => {
  const fecha = String(t.fecha || '').slice(0, 10);
  const hoy = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
  if (t.estado === 'confirmada')              return { key: 'confirmada_transfer', label: 'Transfer confirmada', color: STATUS_HEX.confirmada };
  if (t.estado === 'anulada')                 return { key: 'anulada', label: 'Transfer anulada', color: STATUS_HEX.posible_descarte };
  if (fecha && fecha < hoy && !t.whatsapp)    return { key: 'revisar', label: 'Revisar', color: STATUS_HEX.revisar };
  if (fecha && t.whatsapp)                    return { key: 'confirmada', label: 'Confirmada', color: STATUS_HEX.confirmada };
  if (fecha && (t.historial || []).length)    return { key: 'reagendada', label: 'Reagendada', color: STATUS_HEX.reagendada };
  if (fecha)                                  return { key: 'programada', label: 'Programada', color: STATUS_HEX.programada };
  return { key: 'programar', label: 'Programar', color: STATUS_HEX.programar };
};

// "Tipo de cita" — only in Consultas / Tratamiento previo
export const TIPOS_CITA_TRATAMIENTO_PREVIO = [
  { value: 'tratamiento_previo',  label: 'Tratamiento previo' },
  { value: 'revision',            label: 'Revisión' },
  { value: 'especialidad_medica', label: 'Especialidad médica' },
];
export const tieneTipoCita = (subTab, tipo) => subTab === 'tratamiento_previo' && tipo !== 'laboratorio';

// Old Iniciales motivo, kept only so saved citas still show their label
const MOTIVOS_INICIALES_ANTERIORES = [
  { value: 'evaluacion_psicologica', label: 'Evaluación psicológica' },
];

// Laboratorios — Pre Natal. `protocolo` = green (always), `adicionales` = orange
// (taken only if needed).
// ⚠ The source list didn't mark colors in text: where a line ends with the
// repeated "Prueba de función hepática, Examen general de orina", that part was
// taken as additional. Adjust protocolo/adicionales here if needed.
export const LABS_PRENATAL = [
  { value: 'sdg8',  label: 'SDG 8 – Laboratorios de primer trimestre',
    protocolo: 'BH, química sanguínea 35 elementos, cultivo vaginal, urocultivo y mycoplasma', adicionales: '' },
  { value: 'sdg10', label: 'SDG 10', protocolo: '', adicionales: '' },
  { value: 'sdg12', label: 'SDG 12 (Materno Fetal) – DNA fetal', protocolo: 'DNA fetal', adicionales: '' },
  { value: 'sdg16', label: 'SDG 16 – Laboratorios de segundo trimestre',
    protocolo: 'BH, química sanguínea 35 elementos, cultivo vaginal, urocultivo y mycoplasma',
    adicionales: 'Prueba de función hepática, examen general de orina' },
  { value: 'sdg20', label: 'SDG 20', protocolo: 'Mycoplasma', adicionales: 'Prueba de función hepática' },
  { value: 'sdg22', label: 'SDG 22 (Materno Fetal)', protocolo: '',
    adicionales: 'Prueba de función hepática, examen general de orina' },
  { value: 'sdg24', label: 'SDG 24', protocolo: '',
    adicionales: 'Prueba de función hepática, examen general de orina' },
  { value: 'sdg26', label: 'SDG 26', protocolo: 'Curva de tolerancia a la glucosa, química sanguínea y BH',
    adicionales: 'Prueba de función hepática, examen general de orina' },
  { value: 'sdg30', label: 'SDG 30 – Laboratorios de tercer trimestre',
    protocolo: 'BH, química sanguínea 35 elementos, cultivo vaginal, urocultivo, mycoplasma',
    adicionales: 'Prueba de función hepática, examen general de orina' },
  { value: 'sdg32', label: 'SDG 32 (Materno Fetal)', protocolo: '',
    adicionales: 'Prueba de función hepática, examen general de orina' },
  { value: 'sdg34', label: 'SDG 34', protocolo: '',
    adicionales: 'Prueba de función hepática, examen general de orina' },
  { value: 'sdg35', label: 'SDG 35', protocolo: '',
    adicionales: 'Prueba de función hepática, examen general de orina' },
  { value: 'sdg36', label: 'SDG 36 – Preoperatorio', protocolo: 'BH, tiempos de coagulación, cultivo vaginal',
    adicionales: 'Prueba de función hepática, examen general de orina' },
  { value: 'sdg37', label: 'SDG 37', protocolo: '',
    adicionales: 'Prueba de función hepática, examen general de orina' },
  { value: 'puerperio', label: 'Puerperio',
    protocolo: 'Perfil preeclámptico, BH, urea, creatinina, perfil hepático, proteínas totales en orina, glucosa, curva de tolerancia sin carga de glucosa',
    adicionales: '' },
];

// ── Pre Natal → Citas: calendar of programmed weeks (SDG) ────────────────────
// Each cita's Tipo de cita is a calendar entry (cita.semana_prenatal = its key) or
// an off-calendar week (its number, e.g. '9'). A new cita gets the next calendar
// entry after the last registered one; instead, any off-calendar week between the
// last registered one and that next entry can be chosen (e.g. after 10 SDG: 11 or
// 12 SDG Materno Fetal). An off-calendar week doesn't change the next suggestion.
// desde/hasta: weeks the entry covers (22/24 and 26/28 are one entry each).
// Several entries can share a week (16 SDG, then Laboratorios 2º Trim).
export const CALENDARIO_PRENATAL = [
  { key: 'lab1',     desde: 8,  hasta: 8,  label: 'Laboratorios 1º Trim' },
  { key: 'sdg10',    desde: 10, hasta: 10, label: '10 SDG' },
  { key: 'sdg12',    desde: 12, hasta: 12, label: '12 SDG Materno Fetal' },
  { key: 'sdg16',    desde: 16, hasta: 16, label: '16 SDG' },
  { key: 'lab2',     desde: 16, hasta: 16, label: 'Laboratorios 2º Trim' },
  { key: 'sdg20',    desde: 20, hasta: 20, label: '20 SDG Cultivos' },
  { key: 'sdg22_24', desde: 22, hasta: 24, label: '22/24 SDG Materno Fetal' },
  { key: 'sdg26_28', desde: 26, hasta: 28, label: '26/28 SDG (CTG)' },
  { key: 'sdg30',    desde: 30, hasta: 30, label: '30 SDG' },
  { key: 'lab3',     desde: 30, hasta: 30, label: 'Laboratorios 3º Trim' },
  { key: 'sdg32',    desde: 32, hasta: 32, label: '32 SDG Materno Fetal' },
  { key: 'sdg34',    desde: 34, hasta: 34, label: '34 SDG' },
  { key: 'sdg35',    desde: 35, hasta: 35, label: '35 SDG' },
];
export const SDG_MAX_PRENATAL = 42;   // latest off-calendar week offered after the calendar ends
export const sdgNum = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : null; };
const entradaPorKey = (k) => CALENDARIO_PRENATAL.find(e => e.key === k) || null;
const semanaCubierta = (w) => CALENDARIO_PRENATAL.some(e => w >= e.desde && w <= e.hasta);
/** Position of a Tipo de cita value in the calendar order (null when empty / unknown) */
export const semanaOrden = (v) => {
  if (v == null || v === '') return null;
  const i = CALENDARIO_PRENATAL.findIndex(e => e.key === v);
  if (i >= 0) return CALENDARIO_PRENATAL[i].desde + (i + 1) / 1000;   // same week → list order
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : null;
};
/** Last week a value covers (for the off-calendar weeks that follow it) */
const semanaHasta = (v) => entradaPorKey(v)?.hasta ?? (Number.isFinite(parseInt(v, 10)) ? parseInt(v, 10) : null);
/** Label of a Tipo de cita value */
export const semanaLabel = (v) => {
  if (v == null || v === '') return '';
  const e = entradaPorKey(v);
  return e ? e.label : `${parseInt(v, 10)} SDG (fuera de calendario)`;
};
/** Next calendar entry after value `ultima` (the first one when null); null after the calendar ends */
export const siguienteEntradaCalendario = (ultima) => {
  const o = semanaOrden(ultima);
  if (o == null) return CALENDARIO_PRENATAL[0];
  return CALENDARIO_PRENATAL.find(e => semanaOrden(e.key) > o) || null;
};
/** Suggested Tipo de cita for a new cita, given the last registered value */
export const sugerirSemanaPrenatal = (ultima) => {
  const sig = siguienteEntradaCalendario(ultima);
  if (sig) return sig.key;
  const h = semanaHasta(ultima);
  return h != null && h < SDG_MAX_PRENATAL ? String(h + 1) : null;
};
/** Values selectable after the previous cita's value: off-calendar weeks after it, then the next calendar entry */
export const semanasPermitidas = (anterior) => {
  const sig = siguienteEntradaCalendario(anterior);
  const h = anterior ? semanaHasta(anterior) : null;
  const out = [];
  if (h != null) {
    const tope = sig ? sig.desde - 1 : SDG_MAX_PRENATAL;
    for (let w = h + 1; w <= tope; w++) if (!semanaCubierta(w)) out.push(String(w));
  }
  if (sig) out.push(sig.key);
  return out;
};
/** Last registered value among a list (by calendar order) */
export const ultimaSemanaPrenatal = (valores) =>
  valores.filter(v => semanaOrden(v) != null).sort((a, b) => semanaOrden(a) - semanaOrden(b)).pop() ?? null;

/** Does a Pre Natal Tipo de cita value (calendar key or week number) cover week w? */
export const semanaCubre = (v, w) => {
  const e = entradaPorKey(v);
  if (e) return w >= e.desde && w <= e.hasta;
  return parseInt(v, 10) === w;
};

// ── Psico Social → Seguimiento psicológico ───────────────────────────────────
// Etapas in gestation order. An SDG etapa can be opened only once the Pre Natal
// cita of that week is Programada / Confirmada / Reagendada (→ the seguimiento
// starts as "Programar") or Revisar / Concluida (→ "Revisar").
// "Abrir Cita Previa" is always available. Motivo follows the etapa.
export const ETAPA_PSICO_ABRIR = 'abrir_cita_previa';
export const ETAPAS_PSICO = [
  { key: ETAPA_PSICO_ABRIR, label: 'Abrir Cita Previa', semana: null, alerta: true },
  { key: 'sdg8_seg',   label: '8 SDG Seg Psicológico',  semana: 8 },
  { key: 'sdg12_him2', label: '12 SDG HIM 2',           semana: 12 },
  { key: 'sdg12_eso',  label: '12 SDG ESO',             semana: 12 },
  { key: 'sdg16_seg',  label: '16 SDG Seg Psicológico', semana: 16 },
  { key: 'sdg20_seg',  label: '20 SDG Seg Psicológico', semana: 20 },
  { key: 'sdg22_him3', label: '22 SDG HIM 3',           semana: 22 },
  { key: 'sdg28_seg',  label: '28 SDG Seg Psicológico', semana: 28 },
  { key: 'sdg28_eso',  label: '28 SDG ESO',             semana: 28 },
  { key: 'sdg32_seg',  label: '32 SDG Seg Psicológico', semana: 32 },
  { key: 'sdg34_him',  label: '34 SDG HIM Final',       semana: 34 },
  { key: 'sdg34_eso',  label: '34 SDG ESO',             semana: 34 },
  { key: 'sdg37_seg',  label: '37 Seg Psicológico',     semana: 37 },
];
export const getEtapaPsico = (key) => ETAPAS_PSICO.find(e => e.key === key) || null;
export const MOTIVOS_PSICO = [
  { value: 'aco_gesca',     label: 'Aco GESCA' },                    // SDG etapas
  { value: 'caso_en_curso', label: 'Caso en curso', alerta: true },  // "Abrir Cita Previa"
];
export const motivoPsicoDeEtapa = (key) => (key === ETAPA_PSICO_ABRIR ? 'caso_en_curso' : key ? 'aco_gesca' : '');
export const COMPLEMENTOS_PSICO = [
  { value: 'seguimiento_regular', label: 'Seguimiento Regular' },
  { value: 'retencion_emocional', label: 'Retención Emocional' },
  { value: 'alta_psicologica',    label: 'Alta Psicológica' },
];
export const INCIDENCIAS_PSICO = [
  { value: 'sin_incidencias',     label: 'Sin Incidencias' },
  { value: 'situacion_emocional', label: 'Situación Emocional' },
  { value: 'situacion_parental',  label: 'Situación Parental' },
  { value: 'situacion_medica',    label: 'Situación Médica' },
  { value: 'administrativa',      label: 'Situación Administrativa' },
  { value: 'inconformidad',       label: 'Inconformidad' },
];
/** Starting status of a seguimiento from its Pre Natal cita: 'programar' | 'revisar' | null (not open yet) */
export const psicoStatusDesdePrenatal = (cita) => {
  if (!cita) return null;
  if (cita.asistencia === 'asistio') return 'revisar';                       // Concluida
  const key = computeCitaStatus(cita).key;
  if (['programada', 'confirmada', 'reagendada'].includes(key)) return 'programar';
  if (key === 'revisar') return 'revisar';
  if (['alerta_incidencia', 'posible_descarte'].includes(key) && cita.fecha_cita) {
    return String(cita.fecha_cita).slice(0, 10) < todayYmd() && !isCitaConfirmada(cita) ? 'revisar' : 'programar';
  }
  return null;
};

// ── Pre Natal → Citas: Tipo de cita · Motivo · Especialidad ──────────────────
// Tipo de cita = a calendar week (cita.sdg) → Motivo is always "Pre Natal";
// or "Abrir Cita Previa" (tipo_cita) → Motivo: Especialidad Médica or Análisis
// Clínicos, each with its own Especialidad list, plus Incidencia previa and the
// treatment fields.
export const TIPO_CITA_ABRIR_PREVIA = 'abrir_cita_previa';
export const MOTIVO_PRE_NATAL = 'pre_natal';
export const MOTIVOS_ABRIR_PREVIA = [
  { value: 'especialidad_medica', label: 'Especialidad Médica' },
  { value: 'analisis_clinicos',   label: 'Análisis Clínicos' },
];
export const ESPECIALIDAD_OTRO = 'otro_especificar';
export const ESPECIALIDADES = {
  especialidad_medica: [
    { value: 'ginecologia_general', label: 'Ginecología General' },
    { value: 'medicina_general',    label: 'Medicina General' },
    { value: 'nutricion',           label: 'Nutrición' },
    { value: 'endocrinologia',      label: 'Endocrinología' },
    { value: 'gastroenterologia',   label: 'Gastroenterología' },
    { value: 'urologia',            label: 'Urología' },
    { value: 'dermatologia',        label: 'Dermatología' },
    { value: ESPECIALIDAD_OTRO,     label: 'Otro (especificar)' },
  ],
  analisis_clinicos: [
    { value: 'laboratorios',  label: 'Laboratorios' },
    { value: 'cultivos',      label: 'Cultivos' },
    { value: 'imagenologia',  label: 'Imagenología' },
  ],
};
export const getEspecialidadLabel = (motivo, value) =>
  (ESPECIALIDADES[motivo] || []).find(e => e.value === value)?.label || '';

// Fallbacks for sub-tabs whose lists haven't been defined yet
const MOTIVOS_CITAS_DEFAULT = [
  { value: 'cita_inicial',         label: 'Cita inicial' },
  { value: 'seg_sdg',              label: 'Seg SDG' },
  { value: 'tratamiento_previo',   label: 'Tratamiento previo' },
  { value: 'nutricion',            label: 'Nutrición' },
  { value: 'cultivos_laboratorio', label: 'Cultivos/Laboratorio' },
  { value: 'materno_fetal',        label: 'Materno Fetal' },
  { value: 'otro',                 label: 'Otro' },
];
const MOTIVOS_LABS_DEFAULT = [
  { value: 'laboratorios_generales', label: 'Laboratorios generales' },
  { value: 'otro_lab',               label: 'Otro' },
];

// Offered in every Laboratorios Motivo list (all sub-tabs; not in Citas)
const MOTIVOS_LABS_COMUNES = [
  { value: 'analisis_clinicos',       label: 'Análisis clínicos' },
  { value: 'cultivos_de_laboratorio', label: 'Cultivos de laboratorio' },
];

// sub-tab → motivos, per tipo
const MOTIVOS = {
  cita:        { iniciales: MOTIVOS_CITAS_INICIALES, tratamiento_previo: MOTIVOS_CITAS_TRATAMIENTO_PREVIO },
  laboratorio: { pre_natal: LABS_PRENATAL },
};

// "Otro" always goes last
const isOtro = (m) => m.value === 'otro' || m.value === 'otro_lab';
export const getMotivos = (tipo, subTab) => {
  const list = [
    ...(MOTIVOS[tipo]?.[subTab] || (tipo === 'laboratorio' ? MOTIVOS_LABS_DEFAULT : MOTIVOS_CITAS_DEFAULT)),
    ...(tipo === 'laboratorio' ? MOTIVOS_LABS_COMUNES : []),
  ];
  return [...list.filter(m => !isOtro(m)), ...list.filter(isOtro)];
};

const ALL_MOTIVOS = [
  ...MOTIVOS_CITAS_INICIALES, ...MOTIVOS_INICIALES_ANTERIORES, ...MOTIVOS_CITAS_TRATAMIENTO_PREVIO, ...LABS_PRENATAL, ...MOTIVOS_CITAS_DEFAULT, ...MOTIVOS_LABS_DEFAULT, ...MOTIVOS_LABS_COMUNES,
];
export const getMotivoLabel = (value) => ALL_MOTIVOS.find(m => m.value === value)?.label || '';
/** Label for a cita's motivo: "Otro (especificar)" shows the text typed for it */
export const getCitaMotivoLabel = (cita) =>
  cita?.motivo === MOTIVO_OTRO_ESPECIFICAR
    ? (cita.motivo_otro ? `Otro: ${cita.motivo_otro}` : 'Otro (especificar)')
    : getMotivoLabel(cita?.motivo);
export const getPrenatalLab = (value) => LABS_PRENATAL.find(l => l.value === value) || null;

// ── Incidencias ──────────────────────────────────────────────────────────────
const INCIDENCIAS_CITA_INICIAL = [
  { value: 'obesidad',               label: 'Obesidad – Nutrición',                         categoria: 'si_tratable' },
  { value: 'miomatosis_uterina',     label: 'Miomatosis uterina',                           categoria: 'posible_descarte' },
  { value: 'quiste',                 label: 'Quiste',                                       categoria: 'si_tratable' },
  { value: 'antecedente_obstetrico', label: 'Antecedente obstétrico no favorable (hemorragia uterina, parto pretérmino, restricción de crecimiento, preeclampsia, complicaciones fetales)', categoria: 'posible_descarte' },
  { value: 'toxicomanias',           label: 'Toxicomanías (tabaquismo, alcoholismo)',       categoria: 'posible_descarte' },
  { value: 'implante_dispositivo',   label: 'Implante o dispositivo – Enfermería',          categoria: 'si_tratable' },
  { value: 'multigesta',             label: 'Multigesta',                                   categoria: 'posible_descarte' },
  { value: 'cesarea_iterativa',      label: 'Cesárea iterativa',                            categoria: 'posible_descarte' },
  { value: 'sindrome_asherman',      label: 'Síndrome de Asherman (sinequias uterinas)',    categoria: 'posible_descarte' },
  { value: 'edad_no_favorable',      label: 'Edad no favorable para programa (38 años)',    categoria: 'posible_descarte' },
  { value: 'istmocele',              label: 'Istmocele',                                    categoria: 'posible_descarte' },
];

const INCIDENCIAS_LABORATORIO = [
  { value: 'ivu',                    label: 'Infección de vías urinarias',       categoria: 'si_tratable' },
  { value: 'infeccion_vaginal',      label: 'Infección vaginal',                 categoria: 'si_tratable' },
  { value: 'funciones_hepaticas',    label: 'Funciones hepáticas',               categoria: 'si_tratable' },
  { value: 'vph',                    label: 'VPH',                               categoria: 'posible_descarte' },
  { value: 'papanicolaou_malignas',  label: 'Papanicolaou con células malignas', categoria: 'posible_descarte' },
  { value: 'hipertension',           label: 'Hipertensión',                      categoria: 'posible_descarte' },
  { value: 'diabetes',               label: 'Diabetes',                          categoria: 'posible_descarte' },
  { value: 'hipotiroidismo',         label: 'Hipotiroidismo',                    categoria: 'si_tratable' },
  { value: 'hepatitis_b',            label: 'Hepatitis B',                       categoria: 'posible_descarte' },
  { value: 'micoplasma',             label: 'Micoplasma',                        categoria: 'si_tratable' },
  { value: 'ureaplasma',             label: 'Ureaplasma',                        categoria: 'si_tratable' },
  { value: 'anemia',                 label: 'Anemia',                            categoria: 'si_tratable' },
  { value: 'ets',                    label: 'ETS',                               categoria: 'si_tratable' },
  { value: 'gardnerella',            label: 'Gardnerella',                       categoria: 'si_tratable' },
  { value: 'vaginosis_bacteriana',   label: 'Vaginosis bacteriana',              categoria: 'si_tratable' },
];

// Citas: per sub-tab (only Iniciales defined so far). Laboratorios: same list everywhere.
const INCIDENCIAS = {
  cita:        { iniciales: INCIDENCIAS_CITA_INICIAL },
  laboratorio: { default: INCIDENCIAS_LABORATORIO },
};

export const getIncidencias = (tipo, subTab) =>
  INCIDENCIAS[tipo]?.[subTab] || INCIDENCIAS[tipo]?.default || [];

const ALL_INCIDENCIAS = [...INCIDENCIAS_CITA_INICIAL, ...INCIDENCIAS_LABORATORIO];
export const getIncidencia = (value) => ALL_INCIDENCIAS.find(i => i.value === value) || null;
/** { label, color } of an incidencia's category, or null */
export const getIncidenciaCategoria = (value) =>
  INCIDENCIA_CATEGORIAS[getIncidencia(value)?.categoria] || null;

// ── Resolución and Status cita ───────────────────────────────────────────────
export const RESOLUCION_OPTIONS = [
  { value: 'alerta',            label: 'Alerta' },
  { value: 'alerta_incidencia', label: 'Alerta incidencia' },
  { value: 'no_apta',           label: 'No apta' },
];
// Iniciales has its own options (they decide access to the next sub-tabs)
export const RESOLUCION_OPTIONS_INICIALES = [
  { value: 'apta',         label: 'Apta' },
  { value: 'con_reservas', label: 'Con reservas' },
  { value: 'no_apta',      label: 'No apta' },
];
// Pre Natal → Citas has its own (the last two are alerts: red, status Alerta incidencia)
export const RESOLUCION_OPTIONS_PRENATAL = [
  { value: 'no_presenta_diagnostico', label: 'No presenta Diagnóstico' },
  { value: 'no_presenta_incidencia',  label: 'No presenta Incidencia' },
  { value: 'alerta_incidencia',       label: 'Alerta Incidencia',    alerta: true },
  { value: 'diagnostico_positivo',    label: 'Diagnóstico Positivo', alerta: true },
];
export const RESOLUCIONES_ALERTA = ['alerta_incidencia', 'diagnostico_positivo'];
// Consultas / Tratamiento previo uses the same Apta / Con reservas / No apta
export const getResolucionOptions = (subTab, tipo = 'cita') =>
  ['iniciales', 'tratamiento_previo'].includes(subTab) ? RESOLUCION_OPTIONS_INICIALES
    : subTab === 'pre_natal' && tipo === 'cita' ? RESOLUCION_OPTIONS_PRENATAL
    : RESOLUCION_OPTIONS;

// ── Iniciales → access to the next sub-tabs ──────────────────────────────────
// The next sub-tabs (Tratamiento previo onwards) open only when the 3 Iniciales
// citas exist and each has Resolución "Apta" or "Con reservas".
// Any "No apta" blocks them for good (a posible descarte is suggested).
// Returns { ok, reason: '' | 'no_apta' | 'pendiente', noAptas: [labels], pendientes: [labels] }.
export const getInicialesAcceso = (citasIniciales = []) => {
  const citas = citasIniciales.filter(c => (c.tipo || 'cita') !== 'laboratorio');
  const noAptas = [];
  const pendientes = [];
  MOTIVOS_CITAS_INICIALES.forEach(m => {
    const cita = citas.find(c => c.motivo === m.value);
    if (cita?.resolucion === 'no_apta') noAptas.push(m.label);
    else if (!cita || !['apta', 'con_reservas'].includes(cita.resolucion)) pendientes.push(m.label);
  });
  if (noAptas.length) return { ok: false, reason: 'no_apta', noAptas, pendientes };
  if (pendientes.length) return { ok: false, reason: 'pendiente', noAptas, pendientes };
  return { ok: true, reason: '', noAptas, pendientes };
};

// "Cita confirmada por WhatsApp" checkbox → stored in `status`:
//   'confirmado' = checked, '' = not checked.
// 'completado' comes from the old "Status cita" select (Completada): it is
// still read as confirmed (and as attended, whatever the date).
export const CITA_CONFIRMADA = 'confirmado';
export const isCitaConfirmada = (cita) => cita?.status === 'confirmado' || cita?.status === 'completado';

const todayYmd = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** The cita took place: confirmed and its date has passed (or the old "Completada"). */
// "No Asistió" / "Realizar" buttons (attendance, not the WhatsApp confirmation) → `asistencia`
export const ASISTENCIA = { asistio: 'asistio', no_asistio: 'no_asistio' };

export const isCitaAtendida = (cita) => {
  if (cita?.asistencia === 'asistio') return true;
  if (cita?.asistencia === 'no_asistio') return false;
  if (cita?.status === 'completado') return true;
  const fecha = String(cita?.fecha_cita || '').slice(0, 10);
  return cita?.status === 'confirmado' && !!fecha && fecha < todayYmd();
};

// ── "Status" (automatic) ─────────────────────────────────────────────────────
// Change the rules only here (used by the Cita Previa form and the Sort_GESCA list).
// First rule that applies wins:
//   Resolución "No apta"                          → Posible descarte
//   an Incidencia selected                        → Alerta incidencia
//   "No Asistió" pressed                          → No asistió
//   "Realizar" pressed (attendance)               → Realizada
//   date passed and not confirmed                 → Revisar
//   confirmed by WhatsApp (with a date)           → Confirmada
//   date set after "Reagendar"                    → Reagendada
//   date set                                      → Programada
//   no date                                       → Programar (default)
// "Reagendar" moves the date to the history, clears it, the confirmation and the attendance,
// so a new date (and a new confirmation) can be set. A cita is "reagendada"
// when its history has at least one entry.
// Returns { key, label, color, date (always ''), reagendada }.
// Text color of each status (design): shown as bold italic colored text.
// Also used by the Briefing and the Transferencia statuses with the same names.
export const STATUS_HEX = {
  programar:         '#8fa3d1',   // light grey-blue (default)
  programada:        '#2196f3',   // blue
  confirmada:        '#0b7a5a',   // dark green
  revisar:           '#c0392b',   // dark red
  reagendada:        '#f28c4b',   // orange
  posible_descarte:  '#000000',   // black
  alerta_incidencia: '#ff3b3b',   // red
  asistio:           '#0b7a5a',   // Realizada / Completada / Concluida (dark green)
  no_asistio:        '#c0392b',   // No asistió (dark red, like Revisar)
};
export const CITA_STATUS = {
  posible_descarte:  { label: 'Posible descarte',  color: 'dark',      hex: STATUS_HEX.posible_descarte },
  alerta_incidencia: { label: 'Alerta incidencia', color: 'danger',    hex: STATUS_HEX.alerta_incidencia },
  no_asistio:        { label: 'No asistió',        color: 'danger',    hex: STATUS_HEX.no_asistio },
  asistio:           { label: 'Realizada',         color: 'success',   hex: STATUS_HEX.asistio },
  revisar:           { label: 'Revisar',           color: 'danger',    hex: STATUS_HEX.revisar },
  confirmada:        { label: 'Confirmada',        color: 'success',   hex: STATUS_HEX.confirmada },
  reagendada:        { label: 'Reagendada',        color: 'warning',   hex: STATUS_HEX.reagendada },
  programada:        { label: 'Programada',        color: 'primary',   hex: STATUS_HEX.programada },
  programar:         { label: 'Programar',         color: 'secondary', hex: STATUS_HEX.programar },
};
export const computeCitaStatus = (cita) => {
  const reagendada = parseNoAcudio(cita?.no_acudio).length > 0;
  const fecha = String(cita?.fecha_cita || '').slice(0, 10);
  const confirmada = isCitaConfirmada(cita);
  let key;
  if (cita?.resolucion === 'no_apta')                       key = 'posible_descarte';
  else if (cita?.incidencia || RESOLUCIONES_ALERTA.includes(cita?.resolucion)) key = 'alerta_incidencia';
  else if (cita?.asistencia === 'no_asistio')               key = 'no_asistio';
  else if (cita?.asistencia === 'asistio')                  key = 'asistio';
  else if (fecha && fecha < todayYmd() && !confirmada)      key = 'revisar';
  else if (fecha && confirmada)                             key = 'confirmada';
  else if (fecha && reagendada)                             key = 'reagendada';
  else if (fecha)                                           key = 'programada';
  else                                                      key = 'programar';
  return { key, ...CITA_STATUS[key], date: '', reagendada };
};

// ── "Reagendar" ──────────────────────────────────────────────────────────────
// (stored in `no_acudio`, the field of the old "No acudió" button)
// The reagenda that reaches this many asks first: after it the cita is blocked
// and the only way forward is "Solicitar descarte".
export const NO_ACUDIO_LIMIT = 3;
export { todayYmd };

/** Parses the stored history (JSON text or array) into [{ fecha_cita, remarcada }] */
export const parseNoAcudio = (v) => {
  if (Array.isArray(v)) return v;
  if (!v) return [];
  try { const a = JSON.parse(v); return Array.isArray(a) ? a : []; } catch { return []; }
};