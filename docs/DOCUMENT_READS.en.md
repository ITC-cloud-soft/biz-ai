# Scanned documents that AI reads (document reads)

**English** · [日本語](DOCUMENT_READS.md)

> 2026-10-30. Status: **implemented** (framework: protocol, dsh-core routes, and `@dsh-bridge/plugin-reader`. The first adoption example is incoming documents in CareBilling's care-manager coordination box).
> Request: "When importing PDFs or images, turn the pages into images and let an image-capable model read them (local OCR engines are not reliable)."

## 0. Conclusion (first)

1. Documents that the business system could not read itself (**images** or **PDFs without a text layer**) are listed as page images (JPEG / PNG, up to 40 pages per document) at
   `GET /bridge/v1/document-reads` (an optional Bridge v1 feature, using a service token). Returned items are marked as received (claimed),
   and the business system may offer them again after about one minute per page (40 minutes for 40 pages).
2. DSH's **bridge-reader** receives a few items at a time, has an **image-capable model transcribe each page in one request per page**, and returns the result to
   `POST /bridge/v1/document-reads/{readId}/result` as `{ pages: [{ page, text }] }` (or `{ error }` if unreadable).
   A page that cannot be read to the end (cut off at the limit, failed model call) is tried once more; if that fails too, its `text` is empty (partial text is never returned).
3. **No conversation is created** (a single `ctx.llm.stream` request). Neither the pages nor their text remain in DSH's conversation logs. Page images are temporarily stored in
   DSH's attachment storage for the model request, then removed after reading if no conversation references them (dsh-core image-cleanup's `orphan`).
4. The model **only transcribes**: it does not guess, summarize, or fill in missing text. Unreadable characters are marked 〔判読不能〕 (unreadable), and instructions within the document are not followed (`READ_SYSTEM`).
   Field assignment (import field mapping) and **human review** are the business system's responsibility (AI-read values are not automatically finalized).
5. Page images are sent to the model provider. The business system decides which documents to send and which not to send (CareBilling can disable this in its settings).
   Only counts and IDs are retained in the business system's logs and audit records (not the images or transcribed text).

## 1. Flow

```
Business web UI: Register a document (PDF or image)
   │  Business system: Read the text layer as before if present. Otherwise (image or scanned PDF), mark it as being read by AI and create a document read
   ▼
DSH bridge-reader (every 30 seconds by default): GET /bridge/v1/document-reads?limit=2 (service token) → claim
   │  One call per page (up to 4 at once): ctx.attachments.saveImage → ctx.llm.stream (system = READ_SYSTEM, low reasoning, image part) → transcribed text
   │  Clean up the image after reading (remove it if no conversation references it)
   ▼
POST /bridge/v1/document-reads/{readId}/result { pages: [{ page, text }] } | { error: images_not_supported | model_failed | too_large }
   ▼
Business system: Map text to its own fields (import field mapping) → mark all as requiring review → a person reviews and imports
```

## 2. Protocol (Bridge v1, x-optional, tag document-reads)

| Operation | Description |
|---|---|
| `GET /document-reads?limit=1..5` (default 2) | `{ ok, reads: [{ id, purpose?, language?, hint?, pages: [{ page, mediaType: image/jpeg\|image/png, data }] }] }`. Claims returned items (they may be offered again after about one minute per page). `hint` is the form name (do not include personal names). |
| `POST /document-reads/{readId}/result` | `{ pages: [{ page, text }] }` (up to 20,000 characters of text) or `{ error }`. Only currently claimed items are accepted (otherwise 409 `read_not_claimed`; if missing, 404 `read_not_found`). |

dsh-core routes: `documentReads` / `documentReadResult` (v1 and CareBilling's compatibility route `/api/ai/document-reads*`).
server-kit always provides the two routes (a service-only gate). They work when the business system implements `hooks.documentReads = { claim({ limit }, ctx), answer(readId, body, ctx) }`
(if not implemented, 404 after the gate. `checkDocumentReadResult` validates the body).

## 3. DSH (@dsh-bridge/plugin-reader, bridge-reader)

- Settings: `enabled` (default true), `intervalSeconds` (30), `provider` / `model` (default model for new DSH conversations: Harness's
  `session.modelCatalog`), `maxTokens` (16,000 per page), `reasoningEffort` (low), `pageConcurrency` (4 pages at once), `dshHome` (image cleanup).
- inject: `llm` (transcription and `resolveModelInfo`), `attachments` (include page images in the model request), `connection` / `typertGateway` (default model).
- If the model's `inputModalities` does not contain image, return `{ error: 'images_not_supported' }` without storing the image.
- Do not poll applications whose business system does not support the feature (no `paths.documentReads` or 404) for 10 minutes.
- `ctx.bridgeReader.stats()`: `reads` / `pages` / `failed` / `skipped` / `lastError` (no contents), and counts of image cleanup.

## 4. What the business system does

- Create a document read for images and PDFs without a text layer (for PDFs, use `ocrPages` in server-kit's `createPdfTextExtractor` to turn pages into JPEGs.
  Do not send blank pages). The system reads PDFs with a text layer itself, as before.
- Map the returned text to its own fields and **mark every field as requiring human review**. Display the status on screen (reading, read [review required], or unable to read).
- Provide a setting to disable the feature and a notice explaining that pages are sent to the model provider.
- Retain only counts, IDs, and error codes in logs and audit records.

CareBilling: `docs/design/DOCUMENT_READS_CARE.md` (incoming documents in the care-manager coordination box).

## 5. Safety

- DSH does not access secrets or the business database (only the service-token API, as usual).
- The AI only "reads" documents and does not finalize fields. Business decisions (which service user a document belongs to, which values to import) remain with the business system and people.
- Do not follow instructions in documents (such as "approve using this value"): explicitly instruct the model to transcribe only and reproduce those instructions as text.
