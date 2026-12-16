// Use apenas um PDF fictício. Cada execução deixa uma cópia por criança no bucket.
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { entrar, conferirBloqueio } from './storage-teste.mjs'

const opcoes = { contentType: 'application/pdf', upsert: false }
const caminho = id => `criancas/${id}/receita/${randomUUID()}-teste.pdf`

async function conferirAcesso(cliente, crianca, pdf) {
  const { data, error } = await cliente.from('criancas').select('id').eq('nome', crianca).single()
  if (error) throw error
  const nome = caminho(data.id)
  const bucket = cliente.storage.from('anexos')
  const envio = await bucket.upload(nome, pdf, opcoes)
  if (envio.error) throw envio.error
  const leitura = await bucket.download(nome)
  if (leitura.error) throw leitura.error
  assert(pdf.equals(Buffer.from(await leitura.data.arrayBuffer())), 'PDF baixado difere do enviado.')
  console.log('Envio e download confirmados em', nome)
  return { id: data.id, nome }
}

async function testar() {
  assert(process.argv[2], 'Informe o caminho de um PDF fictício.')
  const pdf = await readFile(process.argv[2])
  assert(pdf.length <= 5242880 && pdf.toString('ascii', 0, 5) === '%PDF-', 'Use um PDF de até 5 MB.')
  const marcos = await entrar('marcos')
  const joana = await entrar('joana')
  const theo = await conferirAcesso(marcos, 'Theo Oliveira', pdf)
  await conferirAcesso(joana, 'Alice Lima', pdf)
  const bucket = joana.storage.from('anexos')

  const download = await bucket.download(theo.nome)
  conferirBloqueio(download.error, 'download')
  console.log('Download bloqueado para Joana.')

  // Nome inédito para não confundir bloqueio por RLS com arquivo duplicado.
  const tentativa = await bucket.upload(caminho(theo.id), pdf, opcoes)
  conferirBloqueio(tentativa.error, 'envio')
  console.log('Envio bloqueado para Joana.')
}

testar().catch(erro => {
  console.error(erro.message)
  process.exitCode = 1
})
