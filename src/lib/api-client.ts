// Calls the API from the browser. Always resolves, so callers only handle one shape.
export type Result = { ok: true; id?: string } | { ok: false; message: string }

export async function callApi(method: 'POST' | 'PATCH', path: string, body = {}): Promise<Result> {
  try {
    const response = await fetch(path, { method, body: JSON.stringify(body) })
    const data = await response.json()
    return response.ok ? { ok: true, id: data.id } : { ok: false, message: data.message }
  } catch {
    return { ok: false, message: 'Something went wrong. Please try again.' }
  }
}
