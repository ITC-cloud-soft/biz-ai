// The sentence sent with files when the employee typed nothing, in the business system's language. ja stays the default.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ATTACHMENT_PROMPTS, DEFAULT_ATTACHMENT_PROMPT, attachmentPromptFor } from '../src/index.mjs'

test('attachmentPromptFor: ja (default) / en / zh / ko, any other language → en', () => {
  assert.equal(attachmentPromptFor(), DEFAULT_ATTACHMENT_PROMPT)
  assert.equal(attachmentPromptFor(''), '添付した資料について説明してください。')
  assert.equal(attachmentPromptFor('ja-JP'), DEFAULT_ATTACHMENT_PROMPT)
  assert.equal(attachmentPromptFor('en-US'), 'Please explain the attached files.')
  assert.equal(attachmentPromptFor('zh_CN'), '请说明附件中的资料。')
  assert.equal(attachmentPromptFor('ko-KR'), '첨부한 자료에 대해 설명해 주세요.')
  assert.equal(attachmentPromptFor('fr-FR'), ATTACHMENT_PROMPTS.en)
  assert.ok(Object.isFrozen(ATTACHMENT_PROMPTS))
})
