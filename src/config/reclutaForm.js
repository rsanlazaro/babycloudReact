// frontend/src/config/reclutaForm.js
// Form of the "Recluta" guests (Baby Cloud → Inicio, views/babycloud/ReclutaHome.js).
// Mirrors backend/services/reclutaForm.js (the backend checks it again on save).

// In numeric order: R1, R3 … R39 (there is no R2 or R13), then Recomendación
export const RECLUTADORES = [
  'R1',
  ...Array.from({ length: 37 }, (_, i) => `R${i + 3}`).filter(r => r !== 'R13'),
  'Recomendación',
];

export const RECLUTA_OPTIONS = {
  hijos: ['1', '2', '3', '4+'],
  partos: ['Ninguno', '1', '2', '3+'],
  cesareas: ['Ninguno', '1', '2', '3+'],
  abortos: ['Espontáneos', 'Inducidos', 'Ninguno'],
  tipo_sangre: ['O +', 'A +', 'B +', 'AB +', 'A -', 'O -', 'B -', 'AB -', 'Revisar', 'ORH+'],
  metodo_anticonceptivo: ['Píldoras', 'Condón', 'Implante', 'Parche', 'DIU', 'Ninguno', 'OTB Ligada', 'Otro'],
  disponibilidad_dia: ['Martes', 'Jueves'],
  disponibilidad_horario: ['11:00', '16:00'],
  contacto: ['Reclutadora', 'Redes sociales', 'Recomendación'],
  reclutador: RECLUTADORES,
};

export const EMPTY_RECLUTA = {
  nombre_completo: '', celular: '', edad: '', fecha_nacimiento: '', peso_kg: '', estatura_cm: '',
  hijos: '', partos: '', cesareas: '', abortos: '', complicaciones: '', tipo_sangre: '',
  metodo_anticonceptivo: '', disponibilidad_dia: '', disponibilidad_horario: '',
  contacto: '', reclutador: '', recomendado_por: '',
};

/** Age in whole years from a "YYYY-MM-DD" birth date ('' when it is not valid) */
export const edadDesde = (ymd) => {
  const m = String(ymd || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  const hoy = new Date();
  let edad = hoy.getFullYear() - Number(m[1]);
  if (hoy.getMonth() + 1 < Number(m[2]) || (hoy.getMonth() + 1 === Number(m[2]) && hoy.getDate() < Number(m[3]))) edad -= 1;
  return edad >= 0 && edad < 120 ? String(edad) : '';
};

/** Same checks as the backend → { field: message } */
export const reclutaErrors = (f) => {
  const e = {};
  const req = (k, label) => { if (!String(f[k] ?? '').trim()) e[k] = `${label} es obligatorio`; };
  req('nombre_completo', 'Nombre completo');
  req('celular', 'Número de celular');
  if (f.celular && !e.celular) {
    const d = String(f.celular).replace(/\D/g, '');
    if (d.length < 10 || d.length > 13) e.celular = 'El celular debe tener 10 dígitos';
  }
  req('edad', 'Edad');
  if (f.edad && !e.edad && (!/^\d+$/.test(String(f.edad)) || Number(f.edad) < 15 || Number(f.edad) > 60)) e.edad = 'Edad entre 15 y 60';
  req('fecha_nacimiento', 'Fecha de nacimiento');
  req('peso_kg', 'Peso');
  if (f.peso_kg && !e.peso_kg && !(Number(f.peso_kg) >= 30 && Number(f.peso_kg) <= 250)) e.peso_kg = 'Peso entre 30 y 250 kg';
  req('estatura_cm', 'Estatura');
  if (f.estatura_cm && !e.estatura_cm && !(Number(f.estatura_cm) >= 120 && Number(f.estatura_cm) <= 220)) e.estatura_cm = 'Estatura entre 120 y 220 cm';
  ['hijos', 'partos', 'cesareas', 'abortos', 'metodo_anticonceptivo', 'disponibilidad_dia', 'disponibilidad_horario', 'contacto']
    .forEach(k => req(k, 'Este campo'));
  if (f.contacto === 'Reclutadora') req('reclutador', 'Reclutador(a)');
  if (f.contacto === 'Recomendación') req('recomendado_por', '¿Quién te recomendó?');
  return e;
};