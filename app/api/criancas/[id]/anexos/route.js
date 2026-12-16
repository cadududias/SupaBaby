import { comCrianca } from "@/lib/api/crianca.js";
import { exigir, numeroId } from "@/lib/api/entrada.js";
import { buscarUm } from "@/lib/api/erros-banco.js";
import { caminhoValido } from "@/lib/api/necessidades.js";
import { falha, ok } from "@/lib/api/respostas.js";

const limite = 5 * 1024 * 1024;
const tipos = ["receita", "atestado"];
const assinaturas = new Map([
  ["application/pdf", [37, 80, 68, 70, 45]],
  ["image/jpeg", [255, 216, 255]],
  ["image/png", [137, 80, 78, 71, 13, 10, 26, 10]],
]);

export async function POST(request, { params }) {
  return comCrianca(params, { papeis: ["pais"] }, async ({ supabase, crianca }) => {
    exigir(Number(request.headers.get("content-length")) <= limite + 65536, "ARQUIVO_INVALIDO");
    const form = await request.formData().catch(() => null);
    const arquivo = form?.get("arquivo");
    const tipo = form?.get("tipo");
    exigir(tipos.includes(tipo) && arquivo instanceof File && arquivo.size <= limite, "ARQUIVO_INVALIDO");
    const inicio = new Uint8Array(await arquivo.slice(0, 8).arrayBuffer());
    exigir(assinaturas.get(arquivo.type)?.every((byte, i) => inicio[i] === byte), "ARQUIVO_INVALIDO");
    const nome = arquivo.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9_.-]+/g, "_").slice(-150) || "arquivo";
    const path = `criancas/${crianca.id}/${tipo}/${crypto.randomUUID()}-${nome}`;
    const { error } = await supabase.storage.from("anexos").upload(path, arquivo, { contentType: arquivo.type });
    if (error) return falha(Number(error.statusCode) === 403 ? "ACESSO_NEGADO" : "ERRO_INTERNO");
    return ok({ path }, 201);
  });
}

export async function GET(request, { params }) {
  return comCrianca(params, {}, async ({ supabase, crianca }) => {
    const filtros = new URL(request.url).searchParams;
    const tipo = filtros.get("tipo");
    const id = numeroId(filtros.get("registro_id"));
    exigir(tipos.includes(tipo));
    const [tabela, campo] = tipo === "receita" ? ["necessidades", "receita_path"] : ["ausencias", "atestado_path"];
    const registro = await buscarUm(supabase.from(tabela).select(campo).eq("id", id).eq("crianca_id", crianca.id));
    const path = registro[campo];
    exigir(caminhoValido(path, crianca.id, tipo), "NAO_ENCONTRADO");
    const { data, error } = await supabase.storage.from("anexos").download(path);
    if (error) return falha([400, 403, 404].includes(Number(error.statusCode)) ? "NAO_ENCONTRADO" : "ERRO_INTERNO");
    return new Response(data, { headers: {
      "Content-Type": assinaturas.has(data.type) ? data.type : "application/octet-stream",
      "Content-Disposition": "attachment",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    } });
  });
}
