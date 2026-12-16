import { createClient } from '@supabase/supabase-js'

// node --env-file=.env.local scripts/criar-usuarios-teste.mjs
const usuarios = [
  ['coordenacao@supababy.test', 'Helena Prado'],
  ['ana@supababy.test', 'Ana Souza'],
  ['bia@supababy.test', 'Beatriz Costa'],
  ['carla@supababy.test', 'Carla Mendes'],
  ['joana@supababy.test', 'Joana Lima'],
  ['caio@supababy.test', 'Caio Lima'],
  ['marcos@supababy.test', 'Marcos Oliveira'],
  ['rafael@supababy.test', 'Rafael Dias'],
  ['bruno@supababy.test', 'Bruno Alves'],
]

function obrigatoria(nome) {
  const valor = process.env[nome]
  if (!valor?.trim()) throw new Error(`Variável ausente: ${nome}`)
  return valor
}

async function executar() {
  const url = obrigatoria('NEXT_PUBLIC_SUPABASE_URL')
  const chave = obrigatoria('SUPABASE_SERVICE_ROLE_KEY')
  const password = obrigatoria('SENHA_USUARIOS_TESTE')
  const { auth } = createClient(url, chave, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const existentes = new Set()
  const perPage = 100
  for (let page = 1; ; page++) {
    const { data, error } = await auth.admin.listUsers({ page, perPage })
    if (error) throw new Error(`Erro ao listar usuários: ${error.message}`)
    for (const usuario of data.users) {
      if (usuario.email) existentes.add(usuario.email.toLowerCase())
    }
    if (!data.nextPage && data.users.length < perPage) break
  }

  for (const [email, nome] of usuarios) {
    if (existentes.has(email)) {
      console.log(`já existe: ${email}`)
      continue
    }
    const { error } = await auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { nome },
    })
    if (error) throw new Error(`Erro ao criar ${email}: ${error.message}`)
    console.log(`criado: ${email}`)
  }
  console.log('Agora rode db/dados.sql no SQL Editor.')
}

executar().catch((erro) => {
  console.error(erro.message)
  process.exitCode = 1
})
