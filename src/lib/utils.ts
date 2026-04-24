export function validateUrl(url: unknown): { valid: true; parsed: URL } | { valid: false; error: string } {
  if (!url || typeof url !== "string") {
    return { valid: false, error: "url is required and must be a string" };
  }

  if (url.length > 4096) {
    return { valid: false, error: "URL is too long (max 4096 characters)" };
  }

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { valid: false, error: "url must use http or https protocol" };
    }
    return { valid: true, parsed };
  } catch {
    return { valid: false, error: "Invalid URL format" };
  }
}

export function validateId(id: string): { valid: true; numId: number } | { valid: false; error: string } {
  const numId = parseInt(id, 10);
  if (isNaN(numId)) {
    return { valid: false, error: "Invalid ID" };
  }
  return { valid: true, numId };
}

export function validateTags(tags: unknown): { valid: true; tags: string[] } | { valid: false; error: string } {
  if (!Array.isArray(tags) || !tags.every((t: unknown) => typeof t === "string")) {
    return { valid: false, error: "tags must be an array of strings" };
  }
  return { valid: true, tags };
}

export function validateCollectionInput(
  body: Record<string, unknown>
): { valid: true; name: string; description: string | null } | { valid: false; error: string } {
  const { name, description } = body;
  if (!name || typeof name !== "string" || !name.trim()) {
    return { valid: false, error: "name is required and must be a non-empty string" };
  }
  if (description !== undefined && description !== null && typeof description !== "string") {
    return { valid: false, error: "description must be a string" };
  }
  return { valid: true, name: name.trim(), description: (description as string) ?? null };
}

export function validateBookmarkId(
  bookmarkId: unknown
): { valid: true; bookmarkId: number } | { valid: false; error: string } {
  if (typeof bookmarkId !== "number" || !Number.isInteger(bookmarkId)) {
    return { valid: false, error: "bookmarkId must be an integer" };
  }
  return { valid: true, bookmarkId };
}

export function validateTokenName(
  name: unknown
): { valid: true; name: string } | { valid: false; error: string } {
  if (!name || typeof name !== "string" || !name.trim()) {
    return { valid: false, error: "name is required and must be a non-empty string" };
  }
  if (name.length > 100) {
    return { valid: false, error: "name must be 100 characters or fewer" };
  }
  return { valid: true, name: name.trim() };
}

export function successResponse<T>(data: T, status = 200) {
  return Response.json({ success: true, data }, { status });
}

export function errorResponse(error: string, status: number) {
  return Response.json({ success: false, error }, { status });
}

export function withCors(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("Access-Control-Allow-Origin", "*");
  headers.set("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
