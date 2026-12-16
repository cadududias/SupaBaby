// Depois de dados.sql e storage.sql. Usa a sessão do responsável e nunca substitui objetos.
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { entrar } from './storage-teste.mjs'

const exemplos = [
  ['receita', 'fdddda29-cc84-4917-b24f-0e83c88804ac'],
  ['atestado', '6b6d0c87-daac-4b36-b4ec-dde5fd2021de'],
]

async function preparar() {
  const marcos = await entrar('marcos')
  const { data: theo, error } = await marcos.from('criancas').select('id').eq('nome', 'Theo Oliveira').single()
  if (error) throw error
  const bucket = marcos.storage.from('anexos')

  for (const [tipo, id] of exemplos) {
    const arquivo = `${tipo}-exemplo.pdf`
    const pdf = await readFile(new URL(`./exemplos/${arquivo}`, import.meta.url))
    const pasta = `criancas/${theo.id}/${tipo}`
    const nome = `${id}-${arquivo}`
    const caminho = `${pasta}/${nome}`
    const lista = await bucket.list(pasta, { search: nome })
    if (lista.error) throw lista.error
    const existe = lista.data.some(item => item.name === nome)
    if (!existe) {
      const envio = await bucket.upload(caminho, pdf, { contentType: 'application/pdf', upsert: false })
      if (envio.error) throw envio.error
    }
    const leitura = await bucket.download(caminho)
    if (leitura.error) throw leitura.error
    assert(pdf.equals(Buffer.from(await leitura.data.arrayBuffer())), `Conteúdo diferente em ${arquivo}. Nada foi substituído.`)
    console.log(arquivo, existe ? 'já existia e foi conferido' : 'enviado e conferido')
  }
}

preparar().catch(erro => {
  console.error(erro.message)
  process.exitCode = 1
})
