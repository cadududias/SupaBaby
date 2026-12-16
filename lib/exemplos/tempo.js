// Relógio de apresentação da creche. A situação persistida vem da API.
export const ANTECEDENCIA_ALERTA_MIN = 15; // Provisório, docs/06-tasks.md, seção 6.
const timeZone = "America/Sao_Paulo";
const fmtDia = new Intl.DateTimeFormat("sv-SE", { timeZone });
const fmtHora = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const fmtFuso = new Intl.DateTimeFormat("en-GB", { timeZone, timeZoneName: "longOffset" });

export const ms = instante => instante instanceof Date ? instante.getTime() : Date.parse(instante);
export const diaSP = instante => fmtDia.format(ms(instante));
export const horaSP = instante => fmtHora.format(ms(instante));
const fuso = instante => fmtFuso.formatToParts(instante).find(p => p.type === "timeZoneName").value.slice(-6);

export function isoSP(instante) {
  const t = ms(instante);
  const segundos = new Date(t).toISOString().slice(17, 19);
  return `${diaSP(instante)}T${horaSP(instante)}:${segundos}${fuso(t)}`;
}

export function isoLocalSP(local) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local ?? "")) return local;
  const base = local + ":00";
  return base + fuso(Date.parse(base + "Z"));
}

export function somaDias(dia, n) {
  const data = new Date(dia + "T12:00:00Z");
  data.setUTCDate(data.getUTCDate() + n);
  return data.toISOString().slice(0, 10);
}
