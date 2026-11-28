import { render, screen, waitFor, within } from "@testing-library/react"
import { describe, it, expect, beforeEach } from "vitest"
import i18n from "i18next"
import { RecipeComments } from "@/components/RecipeComments"
import { newCommentUrl } from "@/lib/comments"

const comments = [
  { id: 3, kind: "comment", name: "Paul", text: "Délicieux !", date: "2026-11-20T10:00:00Z" },
  { id: 4, kind: "tip", name: "Mamie Jeanne", text: "10 min de cuisson en plus.", date: "2026-11-21T10:00:00Z" },
  { id: 5, kind: "bogus", name: "X", text: "ignored", date: "2026-11-22T10:00:00Z" },
]

function mockFetch(ok: boolean, body: unknown) {
  globalThis.fetch = async () => ({ ok, json: async () => body }) as Response
}

describe("RecipeComments", () => {
  beforeEach(() => { i18n.changeLanguage("en") })

  it("lists tips before comments, with the author's name", async () => {
    mockFetch(true, comments)
    render(<RecipeComments slug="tarte" title="Tarte" />)
    await waitFor(() => expect(screen.getByText("Mamie Jeanne")).toBeInTheDocument())
    const items = screen.getAllByRole("listitem")
    expect(items).toHaveLength(2)
    expect(within(items[0]).getByText("Tip")).toBeInTheDocument()
    expect(within(items[0]).getByText("10 min de cuisson en plus.")).toBeInTheDocument()
    expect(within(items[1]).getByText("Paul")).toBeInTheDocument()
    expect(screen.queryByText("ignored")).not.toBeInTheDocument()
  })

  it("shows an empty state when the recipe has no comments file", async () => {
    mockFetch(false, null)
    render(<RecipeComments slug="tarte" title="Tarte" />)
    await waitFor(() => expect(screen.getByText(/No tips yet/)).toBeInTheDocument())
  })

  it("links to the issue form pre-filled with the recipe slug", () => {
    mockFetch(false, null)
    render(<RecipeComments slug="tarte" title="Tarte" />)
    const link = screen.getByRole("link", { name: /Leave a tip/ })
    const url = new URL(link.getAttribute("href")!)
    expect(url.pathname).toBe("/jonasN5/jonasN5.github.io/issues/new")
    expect(url.searchParams.get("template")).toBe("commentaire.yml")
    expect(url.searchParams.get("recette")).toBe("tarte")
    expect(newCommentUrl("a-b", "A")).toContain("recette=a-b")
  })
})
