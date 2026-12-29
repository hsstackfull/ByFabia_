export type JsonBodyResult<T = unknown> =
  | { ok: true; value: T }
  | { ok: false; reason: 'too_large' | 'invalid_json' };

/**
 * Read JSON with an explicit byte ceiling. Content-Length is only an early
 * rejection hint; the actual UTF-8 byte count is always checked after reading.
 */
export async function readJsonBody<T = unknown>(
  request: Request,
  maxBytes = 16 * 1024,
): Promise<JsonBodyResult<T>> {
  const declaredLength = Number(request.headers.get('content-length') || 0);
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    return { ok: false, reason: 'too_large' };
  }

  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > maxBytes) {
      return { ok: false, reason: 'too_large' };
    }
    return { ok: true, value: JSON.parse(raw) as T };
  } catch {
    return { ok: false, reason: 'invalid_json' };
  }
}
