// bridge-reader: claim page images from the business system, have the model transcribe them one page at a time, answer with the text
// (or an error code). The business API, DSH llm and attachments are mocked. Data is fictional.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ReadError, cleanRead, createReaderService } from '../src/service.js'
import { READ_SYSTEM, createModelReader, inject } from '../src/index.js'

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]).toString('base64')
const ID = '11111111-2222-4333-8444-555555555555'
const READ = { id: ID, purpose: 'care_inbox', language: 'ja', hint: 'ケアプラン 第2表', pages: [{ page: 1, mediaType: 'image/png', data: PNG }, { page: 2, mediaType: 'image/png', data: PNG }] }

function fakeApp({ reads = [READ], claimError = null, answerError = null } = {}) {
  const calls = []
  const app = {
    id: 'care-billing',
    paths: { documentReads: '/api/ai/document-reads', documentReadResult: '/api/ai/document-reads/{readId}/result' },
    api: {
      async get(path, opts) { calls.push(['GET', path, opts?.query]); if (claimError) throw claimError; const out = { ok: true, reads }; reads = []; return out },
      async post(path, body) { calls.push(['POST', path, body]); if (answerError) throw answerError; return { ok: true } },
    },
  }
  return { app, calls, registry: { list: () => [app] } }
}

test('inject declares every service the plugin reads', () => {
  assert.deepEqual([...inject].sort(), ['attachments', 'connection', 'llm', 'typertGateway'])
})

test('cleanRead: id, pages (1..40), media types, base64; control characters out of the hint', () => {
  assert.equal(cleanRead(READ).pages.length, 2)
  assert.equal(cleanRead({ ...READ, pages: Array(40).fill(READ.pages[0]) }).pages.length, 40) // 業者の請求書（1 ページ目＋利用者ごと）
  assert.equal(cleanRead({ ...READ, hint: 'a\u0000b' }).hint, 'a b')
  for (const bad of [{ ...READ, id: 'x' }, { ...READ, pages: [] }, { ...READ, pages: Array(41).fill(READ.pages[0]) },
    { ...READ, pages: [{ ...READ.pages[0], mediaType: 'image/gif' }] }, { ...READ, pages: [{ ...READ.pages[0], data: 'x!' }] }]) {
    assert.equal(cleanRead(bad), null)
  }
})

test('tick: claims, reads every page, answers with the text in page order (cut at 20,000 characters)', async () => {
  const { calls, registry } = fakeApp()
  const service = createReaderService({ registry, read: async (r) => r.pages.map((p) => ({ page: p.page, text: p.page === 2 ? 'あ'.repeat(20_010) : '利用者番号 T-0042' })), logger: { warn() {} } })
  await service.tick()
  assert.deepEqual(calls[0], ['GET', '/api/ai/document-reads', { limit: 2 }])
  const [verb, path, body] = calls[1]
  assert.equal(`${verb} ${path}`, `POST /api/ai/document-reads/${ID}/result`)
  assert.deepEqual(body.pages.map((p) => [p.page, p.text.length]), [[1, '利用者番号 T-0042'.length], [2, 20_000]])
  assert.deepEqual({ reads: service.stats().reads, pages: service.stats().pages }, { reads: 1, pages: 2 })
})

test('tick: a model error becomes { error } (codes only); a 409 answer (claim expired) is quiet; malformed reads are skipped', async () => {
  const warnings = []
  const { calls, registry } = fakeApp({ reads: [READ, { id: 'bad' }], answerError: Object.assign(new Error('x'), { status: 409 }) })
  const service = createReaderService({ registry, read: async () => { throw new ReadError('images_not_supported') }, logger: { warn: (...a) => warnings.push(a.join(' ')) } })
  await service.tick()
  assert.deepEqual(calls[1][2], { error: 'images_not_supported' })
  assert.equal(service.stats().skipped, 1)
  assert.ok(!warnings.some((w) => w.includes('answering')), '409 is not a warning')
  const other = createReaderService({ registry: fakeApp().registry, read: async () => { throw new Error('boom 090-1234-5678') }, logger: { warn() {} } })
  await other.tick()
  assert.equal(other.stats().lastError, 'model_failed')
})

test('tick: an application without the capability (404) is not asked again for a while; no paths = not asked', async () => {
  let t = 1000
  const { calls, registry } = fakeApp({ claimError: Object.assign(new Error('nf'), { status: 404 }) })
  const service = createReaderService({ registry, read: async () => [], now: () => t, logger: { warn() {} } })
  await service.tick()
  await service.tick()
  assert.equal(calls.length, 1)
  t += 11 * 60_000
  await service.tick()
  assert.equal(calls.length, 2)
  const bare = { list: () => [{ id: 'x', paths: {}, api: { get: async () => { throw new Error('must not be called') } } }] }
  await createReaderService({ registry: bare, read: async () => [] }).tick()
})

test('model reader: one request per page with the image ref, no temperature (thinking models), 16,000 tokens, the fixed system text; the images go to the cleanup', async () => {
  const requests = []
  const orphans = []
  let ran = 0
  const read = createModelReader({
    llm: {
      resolveModelInfo: async () => ({ inputModalities: ['text', 'image'] }),
      async *stream(o) { requests.push(o); yield { type: 'reasoning-delta', text: 'thinking' }; yield { type: 'text-delta', text: ' 次回の訪問は ' }; yield { type: 'text-delta', text: '11 月 4 日 ' } },
    },
    attachments: { saveImage: async (i) => ({ attachmentId: `sha256:${String(i.name).endsWith('1') ? 'a' : 'b'}`.padEnd(71, '0'), mediaType: i.mediaType, bytes: i.data.length, width: 1, height: 1 }) },
    model: async () => ({ provider: 'deepseek', model: 'v4-flash' }),
    cleanup: { orphan: async (id) => { orphans.push(id) }, run: () => { ran += 1 } },
  })
  const out = await read(cleanRead(READ))
  assert.deepEqual(out, [{ page: 1, text: '次回の訪問は 11 月 4 日' }, { page: 2, text: '次回の訪問は 11 月 4 日' }])
  assert.equal(requests.length, 2)
  assert.equal(requests[0].system, READ_SYSTEM)
  assert.equal(requests[0].temperature, undefined)
  assert.equal(requests[0].maxTokens, 16000)
  assert.deepEqual(requests[0].messages[0].content.map((c) => c.type), ['text', 'image'])
  assert.match(requests[0].messages[0].content[0].text, /ケアプラン 第2表.*ページ 1/)
  assert.equal(orphans.length, 2)
  assert.equal(ran, 1)
})

test('model reader: a model that cannot read images is refused before any image is stored; no model = model_failed', async () => {
  let saved = 0
  const deps = { attachments: { saveImage: async () => { saved += 1; return { attachmentId: 'x' } } }, model: async () => ({ provider: 'p', model: 'm' }) }
  const textOnly = createModelReader({ ...deps, llm: { resolveModelInfo: async () => ({ inputModalities: ['text'] }), async *stream() {} } })
  await assert.rejects(textOnly(cleanRead(READ)), (e) => e instanceof ReadError && e.code === 'images_not_supported')
  assert.equal(saved, 0)
  const none = createModelReader({ ...deps, model: async () => null, llm: { async *stream() {} } })
  await assert.rejects(none(cleanRead(READ)), (e) => e.code === 'model_failed')
})

test('model reader: a page that comes back empty (the reasoning used up the limit) is read once more with a larger limit', async () => {
  const requests = []
  const read = createModelReader({
    llm: {
      resolveModelInfo: async () => ({ inputModalities: ['text', 'image'] }),
      async *stream(o) {
        requests.push(o)
        yield { type: 'reasoning-delta', text: '考え中' }
        if (o.maxTokens > 16000) yield { type: 'text-delta', text: '小計 1,742' }
      },
    },
    attachments: { saveImage: async (i) => ({ attachmentId: `sha256:${i.name}`.padEnd(71, '0'), mediaType: i.mediaType, bytes: i.data.length }) },
    model: async () => ({ provider: 'deepseek', model: 'v4-flash' }),
    logger: { debug() {}, warn() {} },
  })
  const out = await read(cleanRead({ ...READ, pages: [READ.pages[0]] }))
  assert.deepEqual(out, [{ page: 1, text: '小計 1,742' }])
  assert.deepEqual(requests.map((r) => r.maxTokens), [16000, 32768])
})

const later = () => new Promise((resolve) => setImmediate(resolve))
const pagesOf = (n) => Array.from({ length: n }, (_, i) => ({ page: i + 1, mediaType: 'image/png', data: PNG }))
const attachments = { saveImage: async (i) => ({ attachmentId: `sha256:${i.name}`.padEnd(71, '0'), mediaType: i.mediaType, bytes: i.data.length }) }
const model = async () => ({ provider: 'deepseek', model: 'v4-flash' })

/** One scripted answer per call: { text?, finish? } (the last one repeats). */
const scripted = (answers, requests) => ({
  async *stream(o) {
    requests.push(o)
    const a = answers[Math.min(requests.length, answers.length) - 1]
    if (a.text) yield { type: 'text-delta', text: a.text }
    yield { type: 'finish', reason: a.finish ?? { kind: 'stop' } }
  },
})
const quiet = { debug() {}, warn() {} }

test('model reader: a page cut off at the token limit is read again with a larger limit; cut again = an unread page, never half a page', async () => {
  const cut = { text: '1 行目', finish: { kind: 'max-tokens' } }
  let requests = []
  const once = createModelReader({ llm: scripted([cut, { text: '1 行目\n2 行目' }], requests), attachments, model, logger: quiet })
  assert.deepEqual(await once(cleanRead({ ...READ, pages: pagesOf(1) })), [{ page: 1, text: '1 行目\n2 行目' }])
  assert.deepEqual(requests.map((r) => r.maxTokens), [16000, 32768])
  requests = []
  const twice = createModelReader({ llm: scripted([cut], requests), attachments, model, logger: quiet })
  assert.deepEqual(await twice(cleanRead({ ...READ, pages: pagesOf(1) })), [{ page: 1, text: '' }])
  assert.equal(requests.length, 2)
})

test('model reader: DSH reports a failed call as the last chunk (finish error / aborted), not as an exception: wait, read once more; half a page is not an answer', async () => {
  const lost = { text: '1 行目', finish: { kind: 'error', failure: { code: 'STREAM_CLOSED', message: 'the stream ended' } } }
  const waits = []
  const wait = async (ms) => { waits.push(ms) }
  const requests = []
  const read = createModelReader({ llm: scripted([lost, { text: '全部' }], requests), attachments, model, wait, logger: quiet })
  assert.deepEqual(await read(cleanRead({ ...READ, pages: pagesOf(1) })), [{ page: 1, text: '全部' }])
  assert.deepEqual([requests.map((r) => r.maxTokens), waits], [[16000, 16000], [2000]])
  // 混雑：プロバイダーの言う時間だけ待つ（上限 30 秒）。全部のページがだめなら model_failed
  const busy = { finish: { kind: 'aborted', failure: { code: 'RATE_LIMITED', message: 'busy', status: 429, providerRetryAfterMs: 90_000 } } }
  await assert.rejects(createModelReader({ llm: scripted([busy], []), attachments, model, wait, logger: quiet })(cleanRead({ ...READ, pages: pagesOf(2) })), (e) => e instanceof ReadError && e.code === 'model_failed')
  assert.deepEqual(waits.slice(1), [30_000, 30_000])
  // 1 ページだけだめなら、そのページだけ空
  const onlySecond = { async *stream(o) { if (/ページ 2 /.test(o.messages[0].content[0].text)) { yield { type: 'text-delta', text: '途中' }; yield { type: 'finish', reason: lost.finish } } else { yield { type: 'text-delta', text: 'ok' }; yield { type: 'finish', reason: { kind: 'stop' } } } } }
  assert.deepEqual(await createModelReader({ llm: onlySecond, attachments, model, wait, logger: quiet })(cleanRead({ ...READ, pages: pagesOf(3) })), [{ page: 1, text: 'ok' }, { page: 2, text: '' }, { page: 3, text: 'ok' }])
  const noImages = { finish: { kind: 'error', failure: { code: 'BAD_REQUEST', message: 'this model does not support image input' } } }
  await assert.rejects(createModelReader({ llm: scripted([noImages], []), attachments, model, wait, logger: quiet })(cleanRead({ ...READ, pages: pagesOf(1) })), (e) => e.code === 'images_not_supported')
})

test('model reader: low reasoning is asked for only when the model offers it; empty = the model default', async () => {
  const asked = async (reasoning, options = {}) => {
    const requests = []
    const read = createModelReader({
      llm: { resolveModelInfo: async () => ({ inputModalities: ['image'], ...(reasoning ? { reasoning } : {}) }), async *stream(o) { requests.push(o); yield { type: 'text-delta', text: 'x' } } },
      attachments, model, ...options,
    })
    await read(cleanRead({ ...READ, pages: pagesOf(1) }))
    return 'reasoningEffort' in requests[0] ? requests[0].reasoningEffort : 'none'
  }
  const efforts = { efforts: [{ id: 'off' }, { id: 'low' }, { id: 'high' }], defaultEffort: 'high' }
  assert.equal(await asked(efforts), 'low')
  assert.equal(await asked({ efforts: [{ id: 'high' }] }), 'none')
  assert.equal(await asked(null), 'none')
  assert.equal(await asked(efforts, { reasoningEffort: '' }), 'none')
})

test('model reader: at most pageConcurrency pages at once over all documents; the answers stay in page order; images are cleaned up only after the last document', async () => {
  let running = 0
  let most = 0
  let cleanups = 0
  const read = createModelReader({
    llm: {
      async *stream(o) {
        running += 1
        most = Math.max(most, running)
        const page = Number(/ページ (\d+)/.exec(o.messages[0].content[0].text)[1])
        for (let i = 0; i < 12 - page * 2; i += 1) await later() // 後のページほど先に終わる
        yield { type: 'text-delta', text: `p${page}` }
        running -= 1
      },
    },
    attachments, model, pageConcurrency: 3,
    cleanup: { orphan: async () => {}, run: () => { cleanups += 1; assert.equal(running, 0) } },
  })
  const [a, b] = await Promise.all([read(cleanRead({ ...READ, pages: pagesOf(5) })), read(cleanRead({ ...READ, pages: pagesOf(2) }))])
  assert.deepEqual(a.map((p) => [p.page, p.text]), [[1, 'p1'], [2, 'p2'], [3, 'p3'], [4, 'p4'], [5, 'p5']])
  assert.deepEqual(b.map((p) => p.text), ['p1', 'p2'])
  assert.equal(most, 3)
  assert.equal(cleanups, 1)
})

test('model reader: after a page fails, pages not started are not read; the next document still works', async () => {
  let calls = 0
  let broken = true
  const read = createModelReader({
    llm: { async *stream() { calls += 1; await later(); if (broken) throw new Error('boom'); yield { type: 'text-delta', text: 'ok' } } },
    attachments, model, pageConcurrency: 2,
  })
  await assert.rejects(read(cleanRead({ ...READ, pages: pagesOf(6) })), (e) => e instanceof ReadError && e.code === 'model_failed')
  assert.equal(calls, 2)
  broken = false
  assert.equal((await read(cleanRead({ ...READ, pages: pagesOf(6) }))).length, 6)
})

test('tick: the claimed documents are read at the same time, and one failure does not touch the other', async () => {
  const OTHER = '22222222-2222-4333-8444-555555555555'
  const { calls, registry } = fakeApp({ reads: [READ, { ...READ, id: OTHER }] })
  let release
  const both = new Promise((resolve) => { release = resolve })
  let started = 0
  const service = createReaderService({
    registry, logger: { warn() {} },
    read: async (r) => { started += 1; if (started === 2) release(); await both; if (r.id === ID) throw new ReadError('model_failed'); return r.pages.map((p) => ({ page: p.page, text: 'x' })) },
  })
  await service.tick()
  const answers = Object.fromEntries(calls.filter((c) => c[0] === 'POST').map((c) => [c[1], c[2]]))
  assert.deepEqual(answers[`/api/ai/document-reads/${ID}/result`], { error: 'model_failed' })
  assert.equal(answers[`/api/ai/document-reads/${OTHER}/result`].pages.length, 2)
})
