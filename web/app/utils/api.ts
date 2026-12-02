import type { ResponsePayload } from '@weighrelay/shared'

export type ApiResult = { ok: true } | { ok: false; error: string }

/** POSTs a survey snapshot. Never throws: network problems come back as { ok: false, error: 'network' }. */
export async function postResponse(apiBase: string, payload: ResponsePayload): Promise<ApiResult> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15_000)
  try {
    const res = await fetch(`${apiBase}/v1/responses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      credentials: 'omit',
      signal: controller.signal,
    })
    const body = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null
    if (res.ok && body?.ok) return { ok: true }
    return { ok: false, error: body?.error ?? (res.status === 429 ? 'rate_limited' : `http_${res.status}`) }
  } catch {
    return { ok: false, error: 'network' }
  } finally {
    clearTimeout(timer)
  }
}
