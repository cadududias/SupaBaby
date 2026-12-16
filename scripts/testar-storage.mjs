// Use apenas um PDF fictício. Cada execução deixa o anexo de teste no bucket.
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

async function testar() {
  assert(process.argv[2], 'Informe o caminho de um PDF fictício.')
  const pdf = await readFile(process.argv[2])
  assert(pdf.length <= 5242880 && pdf.toString('ascii', 0, 5) === '%PDF-', 'Use um PDF de até 5 MB.')
  const marcos = await entrar('marcos')
  const joana = await entrar('joana')
  const { data: theo, error } = await marcos.from('criancas').select('id').eq('nome', 'Theo Oliveira').single()
  if (error) throw error

  const caminho = () => `criancas/${theo.id}/receita/${randomUUID()}-teste.pdf`
  const nome = caminho()
  const pai = marcos.storage.from('anexos')
  const outra = joana.storage.from('anexos')
  const opcoes = { contentType: 'application/pdf', upsert: false }
  const envio = await pai.upload(nome, pdf, opcoes)
  if (envio.error) throw envio.error
  const leitura = await pai.download(nome)
  if (leitura.error) throw leitura.error
  assert(pdf.equals(Buffer.from(await leitura.data.arrayBuffer())), 'PDF baixado difere do enviado.')
  console.log('Marcos enviou e baixou o PDF em', nome)

  const download = await outra.download(nome)
  assert(download.error && /not found|not_found|unauthorized|access denied|forbidden|permission denied/i.test(download.error.message),
    download.error?.message ?? 'Joana conseguiu baixar o PDF.')
  console.log('Download bloqueado para Joana.')

  // Nome inédito para não confundir bloqueio por RLS com arquivo duplicado.
  const tentativa = await outra.upload(caminho(), pdf, opcoes)
  assert(tentativa.error && /row.level security|unauthorized|access denied|forbidden|permission denied/i.test(tentativa.error.message),
    tentativa.error?.message ?? 'Joana conseguiu enviar o PDF.')
  console.log('Envio bloqueado para Joana.')
}

testar().catch(erro => {
  console.error(erro.message)
  process.exitCode = 1
})
