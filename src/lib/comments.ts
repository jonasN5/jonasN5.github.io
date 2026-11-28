import type { RecipeComment } from "@/types/recipe"

/**
 * Google Apps Script web app (google-apps-script/Code.gs) storing tips & comments in a Google Sheet.
 * Empty = not deployed yet: the comments section stays hidden.
 */
export const COMMENTS_API_URL: string = ""

export const LIMITS = { name: 60, text: 2000 }

export type CommentError = "name_required" | "name_too_long" | "text_required" | "text_too_long" | "rate_limited" | "bad_slug" | "network"

function isComment(c: unknown): c is RecipeComment {
  if (!c || typeof c !== "object") return false
  const o = c as Record<string, unknown>
  return typeof o.name === "string" && typeof o.text === "string" && typeof o.date === "string"
    && (o.kind === "tip" || o.kind === "comment")
}

export async function fetchComments(slug: string, apiUrl = COMMENTS_API_URL): Promise<RecipeComment[]> {
  const res = await fetch(`${apiUrl}?recette=${encodeURIComponent(slug)}`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = await res.json()
  return Array.isArray(data?.comments) ? data.comments.filter(isComment) : []
}

export interface NewComment {
  slug: string
  kind: "tip" | "comment"
  name: string
  text: string
  /** honeypot, must stay empty */
  website?: string
}

export async function postComment(c: NewComment, apiUrl = COMMENTS_API_URL): Promise<{ comment?: RecipeComment; error?: CommentError }> {
  const name = c.name.trim()
  const text = c.text.trim()
  if (!name) return { error: "name_required" }
  if (name.length > LIMITS.name) return { error: "name_too_long" }
  if (!text) return { error: "text_required" }
  if (text.length > LIMITS.text) return { error: "text_too_long" }
  try {
    // text/plain body = "simple" CORS request, which Apps Script accepts (no preflight).
    const res = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ recette: c.slug, type: c.kind, nom: name, message: text, website: c.website ?? "" }),
    })
    const data = await res.json()
    if (data?.ok && isComment(data.comment)) return { comment: data.comment }
    if (data?.ok) return {}
    return { error: (data?.error as CommentError) ?? "network" }
  } catch {
    return { error: "network" }
  }
}
