// frontend/src/config/briefing.js
// Sort_GESCA → Alta Gesca → Briefing (Plática inicial): status rules shared by
// the register (SortGes.js) and the list (SortGesList.js → Admisiones).
// Change the rules only here.
//
// First rule that applies:
//   Descartar          → Descartada
//   Confirmar entrada  → Entrada confirmada
//   Confirmar          → Concluida
//   No Asistió         → No asistió
//   date passed        → Revisar
//   date after Reagendar → Reagendada
//   date               → Programada
//   no date            → Programar
import { todayYmd, STATUS_HEX } from './citaPreviaCatalogs';

/** b: { fecha, asistencia, resultado, reagendas } → { key, label, color, hex } */
export const computeBriefingStatus = (b = {}) => {
  const st = briefingStatusBase(b);
  return { ...st, hex: BRIEFING_HEX[st.key] };
};
const BRIEFING_HEX = {
  descartada: STATUS_HEX.posible_descarte, entrada_confirmada: STATUS_HEX.confirmada,
  concluida: STATUS_HEX.asistio, no_asistio: STATUS_HEX.no_asistio, revisar: STATUS_HEX.revisar,
  reagendada: STATUS_HEX.reagendada, programada: STATUS_HEX.programada, programar: STATUS_HEX.programar,
};
const briefingStatusBase = (b = {}) => {
  const fecha = String(b.fecha || '').slice(0, 10);
  if (b.resultado === 'descartada')         return { key: 'descartada', label: 'Descartada', color: 'danger' };
  if (b.resultado === 'entrada_confirmada') return { key: 'entrada_confirmada', label: 'Entrada confirmada', color: 'success' };
  if (b.asistencia === 'concluida')         return { key: 'concluida', label: 'Concluida', color: 'primary' };
  if (b.asistencia === 'no_asistio')        return { key: 'no_asistio', label: 'No asistió', color: 'danger' };
  if (fecha && fecha < todayYmd())          return { key: 'revisar', label: 'Revisar', color: 'danger' };
  if (fecha && Number(b.reagendas) > 0)     return { key: 'reagendada', label: 'Reagendada', color: 'info' };
  if (fecha)                                return { key: 'programada', label: 'Programada', color: 'primary' };
  return { key: 'programar', label: 'Programar', color: 'secondary' };
};
