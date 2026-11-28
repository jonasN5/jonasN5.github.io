import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, it, expect, beforeEach, vi } from "vitest"
import i18n from "i18next"
import { RecipeComments } from "@/components/RecipeComments"

const API = "https://script.google.com/macros/s/TEST/exec"
const comments = [
  { id: "a", kind: "comment", name: "Paul", text: "Délicieux !", date: "2026-11-20T10:00:00Z" },
  { id: "b", kind: "tip", name: "Mamie Jeanne", text: "10 min de cuisson en plus.", date: "2026-11-21T10:00:00Z" },
  { id: "c", kind: "bogus", name: "X", text: "ignored", date: "2026-11-22T10:00:00Z" },
]

type Call = { url: string; init?: RequestInit }
function mockApi(getBody: unknown, postBody: unknown = { ok: false, error: "network" }) {
  const calls: Call[] = []
  globalThis.fetch = vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, init })
    const body = init?.method === "POST" ? postBody : getBody
    return { ok: true, json: async () => body } as Response
  }) as unknown as typeof fetch
  return calls
}

describe("RecipeComments", () => {
  beforeEach(() => {
    i18n.changeLanguage("en")
    localStorage.clear()
  })

  it("renders nothing until the backend URL is configured", () => {
    const { container } = render(<RecipeComments slug="tarte" apiUrl="" />)
    expect(container).toBeEmptyDOMElement()
  })

  it("lists tips before comments, with the author's name", async () => {
    const calls = mockApi({ ok: true, comments })
    render(<RecipeComments slug="tarte" apiUrl={API} />)
    await waitFor(() => expect(screen.getByText("Mamie Jeanne")).toBeInTheDocument())
    expect(calls[0].url).toBe(`${API}?recette=tarte`)
    const items = screen.getAllByRole("listitem")
    expect(items).toHaveLength(2)
    expect(within(items[0]).getByText("10 min de cuisson en plus.")).toBeInTheDocument()
    expect(within(items[1]).getByText("Paul")).toBeInTheDocument()
    expect(screen.queryByText("ignored")).not.toBeInTheDocument()
  })

  it("requires a name before posting", async () => {
    const user = userEvent.setup()
    const calls = mockApi({ ok: true, comments: [] })
    render(<RecipeComments slug="tarte" apiUrl={API} />)
    await waitFor(() => expect(screen.getByText(/No tips yet/)).toBeInTheDocument())
    await user.type(screen.getByLabelText(/Message/), "Moins de sucre")
    await user.click(screen.getByRole("button", { name: /Post/ }))
    expect(screen.getByRole("alert")).toHaveTextContent("Please enter your name.")
    expect(calls.filter((c) => c.init?.method === "POST")).toHaveLength(0)
  })

  it("posts a tip and shows it right away", async () => {
    const user = userEvent.setup()
    const saved = { id: "z", kind: "tip", name: "Léa", text: "Moins de sucre", date: "2026-11-28T10:00:00Z" }
    const calls = mockApi({ ok: true, comments: [] }, { ok: true, comment: saved })
    render(<RecipeComments slug="tarte" apiUrl={API} />)
    await waitFor(() => expect(screen.getByText(/No tips yet/)).toBeInTheDocument())
    await user.type(screen.getByLabelText(/Your name/), "Léa")
    await user.type(screen.getByLabelText(/Message/), "Moins de sucre")
    await user.click(screen.getByRole("button", { name: /Post/ }))
    await waitFor(() => expect(screen.getByRole("status")).toBeInTheDocument())
    const post = calls.find((c) => c.init?.method === "POST")!
    expect(JSON.parse(post.init!.body as string)).toEqual({ recette: "tarte", type: "tip", nom: "Léa", message: "Moins de sucre", website: "" })
    expect(within(screen.getByRole("list")).getByText("Léa")).toBeInTheDocument()
    expect(localStorage.getItem("recettes-familiales:commenter-name")).toBe("Léa")
  })

  it("shows the server error", async () => {
    const user = userEvent.setup()
    mockApi({ ok: true, comments: [] }, { ok: false, error: "rate_limited" })
    render(<RecipeComments slug="tarte" apiUrl={API} />)
    await user.type(screen.getByLabelText(/Your name/), "Léa")
    await user.type(screen.getByLabelText(/Message/), "Hello")
    await user.click(screen.getByRole("button", { name: /Comment/ }))
    await user.click(screen.getByRole("button", { name: /Post/ }))
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent(/Too many messages/))
  })
})
