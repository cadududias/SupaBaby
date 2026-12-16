import assert from 'node:assert/strict'
import { test } from 'node:test'
import { conferirBloqueio } from '../../scripts/storage-teste.mjs'

for (const operacao of ['download', 'envio']) {
  test(`${operacao} aceita recusa do Storage por permissão`, () => {
    conferirBloqueio({ status: 403, code: 'AccessDenied' }, operacao)
    conferirBloqueio({ status: 400, statusCode: '403', message: 'new row violates row-level security policy' }, operacao)
  })

  test(`${operacao} falha com sessão inválida mesmo se o texto indica bloqueio`, () => {
    for (const erro of [
      { status: 401, message: 'Unauthorized' },
      { status: 400, statusCode: '401', message: 'Access denied' },
      { status: 403, code: 'InvalidJWT', message: 'Access denied' },
    ]) {
      assert.throws(() => conferirBloqueio(erro, operacao), /Sessão inválida/)
    }
  })

  test(`${operacao} rejeita acesso cruzado, duplicação e falhas alheias ao RLS`, () => {
    assert.throws(() => conferirBloqueio(null, operacao), /Joana conseguiu/)
    for (const erro of [
      { status: 409, code: 'ResourceAlreadyExists' },
      { status: 404, code: 'NoSuchBucket' },
      { status: 500, message: 'Access denied' },
    ]) {
      assert.throws(() => conferirBloqueio(erro, operacao), /Erro inesperado/)
    }
  })
}

test('um objeto oculto só comprova bloqueio de download', () => {
  for (const erro of [
    { status: 404, code: 'NoSuchKey' },
    { status: 400, statusCode: '404', message: 'Object not found' },
  ]) {
    conferirBloqueio(erro, 'download')
    assert.throws(() => conferirBloqueio(erro, 'envio'), /Erro inesperado/)
  }
})
