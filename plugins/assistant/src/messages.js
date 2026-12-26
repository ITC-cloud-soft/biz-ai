// The words of bridge-assistant that a person sees in the assistant panel of the business web app, in the four languages
// of the framework (ja / en / zh / ko): the default question for a message with files only, the errors of a turn, the default
// AI employee's name and description, and the DSH session title. The language is the business system's (its manifest's
// system.locale, @dsh-bridge/dsh-core localeOf(app)); no manifest → ja. What only the model reads (the attachment and
// context blocks of the prompt) stays as it is.
import { frameLocale } from '@dsh-bridge/dsh-core'

const ja = Object.freeze({
  attachmentText: '添付した資料について説明してください。',
  sessionTitle: 'AIアシスタント（{application}・職員 {user}）',
  agents: Object.freeze({ assistant: Object.freeze({ name: 'AI アシスタント', description: '業務の質問に、あなたの権限の範囲で答えます。確定・承認はしません。' }) }),
  errors: Object.freeze({
    noResponse: 'AI の応答がありませんでした。もう一度お試しください。',
    noImages: 'この AI のモデルは画像を読めません。画像を外して送ってください。',
    attachmentRefused: '添付ファイルを AI に渡せませんでした（大きさ・形式）。',
    sendFailed: 'AI に送信できませんでした。しばらくしてからもう一度お試しください。',
    stopped: '回答を停止しました。',
    aborted: 'AI の処理が途中で終了しました。もう一度お試しください。',
  }),
  emptyAnswer: '（回答の本文はありませんでした）',
})

const en = Object.freeze({
  attachmentText: 'Please explain the attached files.',
  sessionTitle: 'AI assistant ({application}, employee {user})',
  agents: Object.freeze({ assistant: Object.freeze({ name: 'AI assistant', description: 'Answers your business questions within your permissions. It never finalizes or approves anything.' }) }),
  errors: Object.freeze({
    noResponse: 'The AI did not respond. Please try again.',
    noImages: 'The AI model cannot read images. Please remove the images and send again.',
    attachmentRefused: 'The attached files could not be passed to the AI (size or format).',
    sendFailed: 'The message could not be sent to the AI. Please try again in a little while.',
    stopped: 'The answer was stopped.',
    aborted: 'The AI stopped before finishing. Please try again.',
  }),
  emptyAnswer: '(The answer had no text.)',
})

const zh = Object.freeze({
  attachmentText: '请说明附件中的资料。',
  sessionTitle: 'AI 助理（{application}・员工 {user}）',
  agents: Object.freeze({ assistant: Object.freeze({ name: 'AI 助理', description: '在您的权限范围内回答业务问题。不做确定或审批。' }) }),
  errors: Object.freeze({
    noResponse: 'AI 没有响应。请再试一次。',
    noImages: '此 AI 模型无法读取图片。请移除图片后再发送。',
    attachmentRefused: '附件无法交给 AI（大小或格式）。',
    sendFailed: '无法发送给 AI。请稍后再试。',
    stopped: '已停止回答。',
    aborted: 'AI 的处理中途结束了。请再试一次。',
  }),
  emptyAnswer: '（回答没有正文）',
})

const ko = Object.freeze({
  attachmentText: '첨부한 자료에 대해 설명해 주세요.',
  sessionTitle: 'AI 어시스턴트 ({application}, 직원 {user})',
  agents: Object.freeze({ assistant: Object.freeze({ name: 'AI 어시스턴트', description: '업무 질문에 회원님의 권한 범위 안에서 답합니다. 확정이나 승인은 하지 않습니다.' }) }),
  errors: Object.freeze({
    noResponse: 'AI의 응답이 없었습니다. 다시 시도해 주세요.',
    noImages: '이 AI 모델은 이미지를 읽을 수 없습니다. 이미지를 빼고 다시 보내 주세요.',
    attachmentRefused: '첨부 파일을 AI에 전달하지 못했습니다(크기 또는 형식).',
    sendFailed: 'AI에 보내지 못했습니다. 잠시 후 다시 시도해 주세요.',
    stopped: '답변을 중지했습니다.',
    aborted: 'AI 처리가 도중에 끝났습니다. 다시 시도해 주세요.',
  }),
  emptyAnswer: '(답변 본문이 없었습니다)',
})

export const MESSAGES = Object.freeze({ ja, en, zh, ko })
export const messagesFor = (locale) => MESSAGES[frameLocale(locale)]
