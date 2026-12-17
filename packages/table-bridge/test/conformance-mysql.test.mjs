import { test } from 'node:test'
import { runConformance } from './conformance-run.mjs'

if (process.env.FW_TEST_MYSQL_URL) await runConformance('mysql')
else test('table-bridge conformance on mysql', { skip: 'FW_TEST_MYSQL_URL is not set' }, () => {})
