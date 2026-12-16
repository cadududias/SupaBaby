const formato = new Intl.DateTimeFormat("en-GB", {
  timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", timeZoneName: "longOffset",
});

export function validarData(texto) {
  if (typeof texto !== "string" || !/^\d{4}-\d\d-\d\d$/.test(texto)) return false;
  const data = new Date(texto + "T00:00:00Z");
  return Number.isFinite(data.getTime()) && data.toISOString().slice(0, 10) === texto;
}

export function instanteValido(iso) {
  return typeof iso === "string" && validarData(iso.slice(0, 10)) &&
    /^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d(:[0-5]\d(\.\d{1,6})?)?(Z|[+-]\d\d:\d\d)$/.test(iso) &&
    Number.isFinite(Date.parse(iso));
}

export function paraInstanteSP(iso) {
  const p = Object.fromEntries(formato.formatToParts(new Date(iso)).map(({ type, value }) => [type, value]));
  const fuso = p.timeZoneName.match(/[+-]\d\d:\d\d$/)[0];
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}${fuso}`;
}

export function somarDias(dia, dias) {
  const data = new Date(dia + "T00:00:00Z");
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}

// Resolve o deslocamento local para cada extremo, inclusive em mudanças de fuso.
export function instanteLocal(dia, hora) {
  const local = dia + "T" + hora + ":00";
  const fuso = paraInstanteSP(local + "Z").slice(-6);
  return paraInstanteSP(local + fuso);
}

export function intervaloDoDia(dia) {
  return { inicio: instanteLocal(dia, "00:00"), fim: instanteLocal(somarDias(dia, 1), "00:00") };
}
