import { parseIssueSections } from "./issue-form.mjs"

// Headings of .github/ISSUE_TEMPLATE/commentaire.yml — keep in sync.
const HEADINGS = { recipe: "Recette", name: "Votre nom", kind: "Type", text: "Message" }

export const LIMITS = { name: 60, text: 2000 }
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

// Strip control characters (keep newlines/tabs) and trim.
function clean(value) {
  return (value || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim()
}

// Parse a "recipe-comment" issue into an entry, or return { error } (French, shown to the author).
export function parseCommentIssue(issue) {
  const sections = parseIssueSections(issue.body)
  const slug = clean(sections[HEADINGS.recipe]).toLowerCase()
  const name = clean(sections[HEADINGS.name]).replace(/\s+/g, " ")
  const text = clean(sections[HEADINGS.text]).replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n")
  const kind = /^conseil/i.test(clean(sections[HEADINGS.kind])) ? "tip" : "comment"

  if (!SLUG_RE.test(slug)) return { error: "L'identifiant de la recette est manquant ou invalide. Utilisez le bouton « Laisser un conseil » sur la page de la recette." }
  if (!name) return { error: "Merci d'indiquer votre nom." }
  if (name.length > LIMITS.name) return { error: `Le nom ne doit pas dépasser ${LIMITS.name} caractères.` }
  if (!text) return { error: "Le message est vide." }
  if (text.length > LIMITS.text) return { error: `Le message ne doit pas dépasser ${LIMITS.text} caractères.` }

  return {
    slug,
    entry: { id: issue.number, kind, name, text, date: issue.created_at ?? new Date().toISOString() },
  }
}

// Insert or replace (same issue number, e.g. after an edit) and keep chronological order.
export function upsertComment(list, entry) {
  const next = (Array.isArray(list) ? list : []).filter((c) => c.id !== entry.id)
  next.push(entry)
  return next.sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id)
}
