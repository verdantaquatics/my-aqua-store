/**
 * Tiny fetch wrapper with the same shape as axios ({ data }, and err.response.data
 * on failure), for components loaded on every storefront page. Avoids shipping
 * axios to every visitor's phone.
 */
export class HttpError extends Error {
  response: { status: number; data: any }
  constructor(status: number, data: any) {
    super((data && typeof data === 'object' && data.error) || `Request failed with status ${status}`)
    this.response = { status, data }
  }
}

async function request<T = any>(method: string, url: string, body?: unknown): Promise<{ data: T }> {
  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined
  })
  const text = await res.text()
  let data: any = text
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    // not JSON: keep the raw text
  }
  if (!res.ok) throw new HttpError(res.status, data)
  return { data }
}

const http = {
  get: <T = any>(url: string) => request<T>('GET', url),
  post: <T = any>(url: string, body?: unknown) => request<T>('POST', url, body ?? {}),
  put: <T = any>(url: string, body?: unknown) => request<T>('PUT', url, body ?? {}),
  delete: <T = any>(url: string) => request<T>('DELETE', url)
}

export default http
