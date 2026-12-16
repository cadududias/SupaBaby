// Formatação de datas e idades da área dos pais. Tudo em horário de São Paulo e a partir de strings AAAA-MM-DD.
import { diaSP, horaSP } from "@/lib/exemplos/regras-exemplo";

const partes = (dia) => String(dia).split("-").map(Number);

/** "10 meses", "1 ano e 3 meses", "12 dias". `hoje` é um AAAA-MM-DD (use diaSP(agora())). */
export function idadeTexto(nascimento, hoje) {
  const [a, m, d] = partes(nascimento);
  const [ha, hm, hd] = partes(hoje);
  let meses = (ha - a) * 12 + (hm - m);
  if (hd < d) meses -= 1;
  if (meses < 1) {
    const dias = Math.max(0, Math.round((Date.UTC(ha, hm - 1, hd) - Date.UTC(a, m - 1, d)) / 86400000));
    return dias === 1 ? "1 dia" : `${dias} dias`;
  }
  if (meses < 24) return meses === 1 ? "1 mês" : `${meses} meses`;
  const anos = Math.floor(meses / 12);
  const resto = meses % 12;
  const textoAnos = `${anos} anos`;
  if (!resto) return textoAnos;
  return `${textoAnos} e ${resto === 1 ? "1 mês" : `${resto} meses`}`;
}

/** "15/12/2026" */
export function dataBR(dia) {
  const [a, m, d] = partes(dia);
  return `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${a}`;
}

const extenso = new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
/** "terça-feira, 15 de dezembro" */
export const diaPorExtenso = (dia) => extenso.format(new Date(`${dia}T12:00:00Z`));

/** "hoje às 10:40" ou "14/12/2026 às 08:30". */
export function quandoTexto(instante, hoje) {
  const dia = diaSP(instante);
  return `${dia === hoje ? "hoje" : dataBR(dia)} às ${horaSP(instante)}`;
}

export const primeiroNome = (nome) => String(nome ?? "").trim().split(/\s+/)[0] || "";
export const iniciais = (nome) =>
  String(nome ?? "").trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("");
