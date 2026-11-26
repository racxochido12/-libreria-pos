/** Catálogo c_RegimenFiscal del SAT (CFDI 4.0). */
export const REGIMENES_FISCALES: { clave: string; nombre: string }[] = [
  { clave: "601", nombre: "General de Ley Personas Morales" },
  { clave: "603", nombre: "Personas Morales con Fines no Lucrativos" },
  { clave: "605", nombre: "Sueldos y Salarios e Ingresos Asimilados a Salarios" },
  { clave: "606", nombre: "Arrendamiento" },
  { clave: "607", nombre: "Régimen de Enajenación o Adquisición de Bienes" },
  { clave: "608", nombre: "Demás ingresos" },
  { clave: "610", nombre: "Residentes en el Extranjero sin Establecimiento Permanente en México" },
  { clave: "611", nombre: "Ingresos por Dividendos (socios y accionistas)" },
  { clave: "612", nombre: "Personas Físicas con Actividades Empresariales y Profesionales" },
  { clave: "614", nombre: "Ingresos por intereses" },
  { clave: "615", nombre: "Régimen de los ingresos por obtención de premios" },
  { clave: "616", nombre: "Sin obligaciones fiscales" },
  { clave: "620", nombre: "Sociedades Cooperativas de Producción que optan por diferir sus ingresos" },
  { clave: "621", nombre: "Incorporación Fiscal" },
  { clave: "622", nombre: "Actividades Agrícolas, Ganaderas, Silvícolas y Pesqueras" },
  { clave: "623", nombre: "Opcional para Grupos de Sociedades" },
  { clave: "624", nombre: "Coordinados" },
  { clave: "625", nombre: "Actividades Empresariales con ingresos a través de Plataformas Tecnológicas" },
  { clave: "626", nombre: "Régimen Simplificado de Confianza" },
];

/** Usos de CFDI más comunes para la venta de libros (catálogo c_UsoCFDI). */
export const USOS_CFDI: { clave: string; nombre: string }[] = [
  { clave: "G01", nombre: "Adquisición de mercancías" },
  { clave: "G02", nombre: "Devoluciones, descuentos o bonificaciones" },
  { clave: "G03", nombre: "Gastos en general" },
  { clave: "S01", nombre: "Sin efectos fiscales" },
];

const RFC = /^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$/;

/** Valida formato de RFC (12 caracteres persona moral, 13 persona física). */
export function validarRFC(rfc: string): string | null {
  const r = rfc.trim().toUpperCase();
  if (!r) return null;
  if (!RFC.test(r)) return "El RFC no tiene un formato válido (12 o 13 caracteres).";
  const [, y, m, d] = /^[A-ZÑ&]{3,4}(\d{2})(\d{2})(\d{2})/.exec(r) ?? [];
  if (Number(m) < 1 || Number(m) > 12 || Number(d) < 1 || Number(d) > 31 || y === undefined)
    return "La fecha dentro del RFC no es válida.";
  return null;
}
