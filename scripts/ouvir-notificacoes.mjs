// node --env-file=.env.local scripts/ouvir-notificacoes.mjs joana@supababy.test
import { createClient } from '@supabase/supabase-js'

function obrigatoria(nome) {
  const valor = process.env[nome]
  if (!valor?.trim()) throw new Error(`Variável ausente: ${nome}`)
  return valor
}

async function ouvir() {
  const email = process.argv[2]?.trim().toLowerCase()
  if (!email || !/^[^@\s]+@[^@\s]+$/.test(email)) {
    throw new Error('Informe o e-mail de teste. Exemplo: joana@supababy.test')
  }
  const url = obrigatoria('NEXT_PUBLIC_SUPABASE_URL')
  const chave = obrigatoria('NEXT_PUBLIC_SUPABASE_ANON_KEY')
  const password = process.env[email] || obrigatoria('SENHA_USUARIOS_TESTE')
  const cliente = createClient(url, chave, { auth: { persistSession: false } })
  const { error } = await cliente.auth.signInWithPassword({ email, password })
  if (error) throw new Error(`Falha ao entrar: ${error.message}`)

  // Sem filtro de destinatário no cliente, para exercitar a política de leitura.
  const canal = cliente.channel('avisos')
    .on('postgres_changes', {
      event: 'INSERT', schema: 'public', table: 'notificacoes',
    }, ({ new: aviso }) => {
      console.log(aviso.tipo, aviso.criada_em, 'aviso', aviso.id, 'ocorrencia_id', aviso.ocorrencia_id ?? '-')
    })

  let encerrando = false
  async function encerrar() {
    if (encerrando) return
    encerrando = true
    await cliente.removeChannel(canal)
    await cliente.auth.stopAutoRefresh()
  }
  process.once('SIGINT', encerrar)
  process.once('SIGTERM', encerrar)

  canal.subscribe((estado, erro) => {
    if (encerrando) return
    if (estado === 'SUBSCRIBED') {
      console.log(`Ouvindo notificações de ${email}. Ctrl+C para sair.`)
    } else if (estado === 'CHANNEL_ERROR' || estado === 'TIMED_OUT' || estado === 'CLOSED') {
      console.error('Falha no Realtime:', estado, erro?.message ?? '')
      process.exitCode = 1
      void encerrar()
    }
  })
}

ouvir().catch(erro => {
  console.error(erro.message)
  process.exitCode = 1
})
