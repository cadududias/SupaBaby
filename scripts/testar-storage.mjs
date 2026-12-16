// Use apenas um PDF fictício. Cada execução deixa uma cópia por criança no bucket.
import { readFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import { createClient } from '@supabase/supabase-js'

async function entrar(usuario) {
  const email = usuario + '@supababy.test'
  const password = process.env[email] || process.env.SENHA_USUARIOS_TESTE
  assert(password, 'Defina SENHA_USUARIOS_TESTE ou a senha individual de ' + email)
  const cliente = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  const { error } = await cliente.auth.signInWithPassword({ email, password })
  if (error) throw error
  return cliente
}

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

function conferirBloqueio(erro, operacao) {
  assert(erro, `Joana conseguiu fazer ${operacao} na pasta do Theo.`)
  const { status, code } = erro
  const statusCode = String(erro.statusCode ?? status)
  if (status === 401 || statusCode === '401' || code === 'InvalidJWT') {
    throw new Error(`Sessão inválida no ${operacao}. Confira a autenticação de Joana.`)
  }

  // O Storage pode ocultar um objeto privado com NoSuchKey no download.
  // Respostas antigas usam HTTP 400 com o status real no corpo, sem code.
  const negado = code ? code === 'AccessDenied'
    : statusCode === '403' && /row-level security|access denied/i.test(erro.message)
  const oculto = code ? code === 'NoSuchKey'
    : statusCode === '404' && /^object not found\.?$/i.test(erro.message)
  if (negado && (status === 403 || status === 400)) return
  if (operacao === 'download' && oculto && (status === 404 || status === 400)) return
  throw new Error(`Erro inesperado no ${operacao} (${code ?? statusCode}): ${erro.message}`)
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
