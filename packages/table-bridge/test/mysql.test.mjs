import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { parseYaml } from '@dsh-bridge/protocol'
import { loadConfig, q } from '../src/index.mjs'
import { EXAMPLE, BFF_SECRET, SERVICE_TOKEN } from './helpers.mjs'

test('MySQL configuration uses the database URL and rejects a mismatched scheme', () => {
  const config = parseYaml(readFileSync(EXAMPLE, 'utf8'))
  config.database = { kind: 'mysql', url: '${DATABASE_URL}' }
  const env = { DATABASE_URL: 'mysql://localhost/requests', TABLE_BRIDGE_BFF_SECRET: BFF_SECRET, TABLE_BRIDGE_SERVICE_TOKEN: SERVICE_TOKEN }
  assert.deepEqual(loadConfig({ config }, { env }).database, { kind: 'mysql', url: env.DATABASE_URL, max: 5 })
  env.DATABASE_URL = 'postgres://localhost/requests'
  assert.throws(() => loadConfig({ config }, { env }), /database.url/)
})

test('MySQL reorders repeated parameters without changing quoted text', async () => {
  const db = {
    prepare() { assert.fail('mysql2 connections also expose prepare') },
    async execute(text, args) {
      assert.equal(text, "select `order` from `app`.`requests` where a = ? and b = ? and c = ? and d = '$1'")
      assert.deepEqual(args, ['second', 'first', 'second'])
      return [[{ order: 1 }], []]
    },
  }
  assert.deepEqual(await q(db, `select "order" from "app"."requests" where a = $2 and b = $1 and c = $2 and d = '$1'`, ['first', 'second']),
    { rows: [{ order: 1 }], count: 1 })
  assert.deepEqual(await q({ execute: async () => [{ affectedRows: 0 }] }, 'delete from requests where id = $1', [1]), { rows: [], count: 0 })
})
