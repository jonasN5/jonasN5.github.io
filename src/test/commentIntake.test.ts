import { describe, it, expect } from "vitest"
// @ts-expect-error — plain JS module used by the GitHub Action
import { parseCommentIssue, upsertComment } from "../../scripts/lib/comments.mjs"

const body = (fields: Record<string, string>) =>
  Object.entries(fields).map(([k, v]) => `### ${k}\n\n${v}`).join("\n\n")

const issue = (fields: Record<string, string>) => ({
  number: 12,
  created_at: "2026-11-28T10:00:00Z",
  body: body({ Recette: "tarte-aux-pommes", "Votre nom": "Mamie", Type: "Conseil (astuce, ajustement de la recette)", Message: "Moins de sucre.", ...fields }),
})

describe("parseCommentIssue", () => {
  it("parses a tip", () => {
    expect(parseCommentIssue(issue({}))).toEqual({
      slug: "tarte-aux-pommes",
      entry: { id: 12, kind: "tip", name: "Mamie", text: "Moins de sucre.", date: "2026-11-28T10:00:00Z" },
    })
  })

  it("parses a comment", () => {
    expect(parseCommentIssue(issue({ Type: "Commentaire" })).entry.kind).toBe("comment")
  })

  it("requires a name", () => {
    expect(parseCommentIssue(issue({ "Votre nom": "_No response_" })).error).toMatch(/nom/)
    expect(parseCommentIssue(issue({ "Votre nom": "   " })).error).toMatch(/nom/)
  })

  it("rejects bad slugs, empty or overlong messages", () => {
    expect(parseCommentIssue(issue({ Recette: "../etc/passwd" })).error).toBeTruthy()
    expect(parseCommentIssue(issue({ Message: "" })).error).toBeTruthy()
    expect(parseCommentIssue(issue({ Message: "a".repeat(2001) })).error).toBeTruthy()
    expect(parseCommentIssue(issue({ "Votre nom": "a".repeat(61) })).error).toBeTruthy()
  })
})

describe("upsertComment", () => {
  it("replaces an edited entry and keeps date order", () => {
    const a = { id: 1, kind: "tip", name: "A", text: "x", date: "2026-01-02T00:00:00Z" }
    const b = { id: 2, kind: "comment", name: "B", text: "y", date: "2026-01-01T00:00:00Z" }
    const list = upsertComment(upsertComment([], a), b)
    expect(list.map((c: { id: number }) => c.id)).toEqual([2, 1])
    const edited = upsertComment(list, { ...a, text: "z" })
    expect(edited).toHaveLength(2)
    expect(edited[1].text).toBe("z")
  })
})
