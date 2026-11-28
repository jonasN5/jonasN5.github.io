import { useEffect, useState, type FormEvent } from "react"
import { useTranslation } from "react-i18next"
import { Lightbulb, MessageCircle, Send } from "lucide-react"
import { Input } from "@/components/ui/input"
import { COMMENTS_API_URL, LIMITS, fetchComments, postComment, type CommentError } from "@/lib/comments"
import type { RecipeComment } from "@/types/recipe"

const NAME_KEY = "recettes-familiales:commenter-name"

function readSavedName() {
  try { return localStorage.getItem(NAME_KEY) ?? "" } catch { return "" }
}

export function RecipeComments({ slug, apiUrl = COMMENTS_API_URL }: { slug: string; apiUrl?: string }) {
  const { t, i18n } = useTranslation()
  const [comments, setComments] = useState<RecipeComment[]>([])
  const [loadFailed, setLoadFailed] = useState(false)
  const [name, setName] = useState(readSavedName)
  const [kind, setKind] = useState<"tip" | "comment">("tip")
  const [text, setText] = useState("")
  const [website, setWebsite] = useState("")
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<CommentError | null>(null)
  const [sent, setSent] = useState(false)

  useEffect(() => {
    if (!apiUrl) return
    let cancelled = false
    fetchComments(slug, apiUrl)
      .then((list) => { if (!cancelled) { setComments(list); setLoadFailed(false) } })
      .catch(() => { if (!cancelled) setLoadFailed(true) })
    return () => { cancelled = true }
  }, [slug, apiUrl])

  if (!apiUrl) return null

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSent(false)
    setSending(true)
    const result = await postComment({ slug, kind, name, text, website }, apiUrl)
    setSending(false)
    if (result.error) {
      setError(result.error)
      return
    }
    try { localStorage.setItem(NAME_KEY, name.trim()) } catch { /* private mode */ }
    if (result.comment) setComments((prev) => [...prev, result.comment!])
    setText("")
    setSent(true)
  }

  // Tips first (they change how you cook the recipe), newest first within each kind.
  const sorted = [...comments].sort((a, b) =>
    a.kind === b.kind ? b.date.localeCompare(a.date) : a.kind === "tip" ? -1 : 1
  )
  const formatDate = (iso: string) => {
    const d = new Date(iso)
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(i18n.language, { day: "numeric", month: "long", year: "numeric" })
  }

  const kindButton = (value: "tip" | "comment") => (
    <button
      type="button"
      onClick={() => setKind(value)}
      aria-pressed={kind === value}
      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-widest transition-colors cursor-pointer ${
        kind === value ? "gradient-primary text-primary-foreground" : "bg-surface-high text-muted-foreground hover:text-foreground"
      }`}
    >
      {value === "tip" ? <Lightbulb className="h-3.5 w-3.5" /> : <MessageCircle className="h-3.5 w-3.5" />}
      {t(value === "tip" ? "comments.tip" : "comments.comment")}
    </button>
  )

  return (
    <section aria-labelledby="comments-title" className="mb-8 max-w-4xl mx-auto print:hidden">
      <h2 id="comments-title" className="font-headline text-xl font-bold tracking-[-0.02em] text-primary mb-4">
        {t("comments.title")}
        {comments.length > 0 && <span className="ml-2 text-sm font-normal text-muted-foreground">({comments.length})</span>}
      </h2>

      {loadFailed ? (
        <p className="text-sm text-muted-foreground mb-6">{t("comments.loadError")}</p>
      ) : sorted.length === 0 ? (
        <p className="text-sm text-muted-foreground mb-6">{t("comments.empty")}</p>
      ) : (
        <ul className="space-y-3 mb-6">
          {sorted.map((c) => (
            <li
              key={c.id}
              className={`rounded-[1.25rem] px-5 py-4 ${c.kind === "tip" ? "bg-primary/8 border-l-4 border-primary" : "bg-surface-low"}`}
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mb-1.5 text-xs">
                <span className={`inline-flex items-center gap-1 font-semibold uppercase tracking-widest ${c.kind === "tip" ? "text-primary" : "text-muted-foreground"}`}>
                  {c.kind === "tip" ? <Lightbulb className="h-3.5 w-3.5" /> : <MessageCircle className="h-3.5 w-3.5" />}
                  {t(c.kind === "tip" ? "comments.tip" : "comments.comment")}
                </span>
                <span className="text-muted-foreground">·</span>
                <span className="font-semibold text-foreground">{c.name}</span>
                {formatDate(c.date) && <span className="text-muted-foreground">· {formatDate(c.date)}</span>}
              </div>
              <p className="text-sm leading-relaxed text-foreground whitespace-pre-line break-words">{c.text}</p>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={onSubmit} className="rounded-[1.25rem] bg-surface-low px-5 py-5 space-y-4" noValidate>
        <h3 className="font-semibold text-sm">{t("comments.formTitle")}</h3>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t("comments.kind")}>
          {kindButton("tip")}
          {kindButton("comment")}
        </div>
        <label className="block">
          <span className="block text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-1.5">{t("comments.name")} *</span>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={LIMITS.name}
            required
            autoComplete="name"
            placeholder={t("comments.namePlaceholder")}
          />
        </label>
        <label className="block">
          <span className="block text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-1.5">{t("comments.message")} *</span>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={LIMITS.text}
            required
            rows={4}
            placeholder={t(kind === "tip" ? "comments.tipPlaceholder" : "comments.commentPlaceholder")}
            className="w-full rounded-xl bg-surface-high px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:bg-surface-lowest focus-visible:shadow-[inset_0_0_0_1px_rgba(192,90,62,0.2)]"
          />
        </label>
        {/* Honeypot for bots — hidden from people and screen readers */}
        <input
          type="text"
          name="website"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="absolute -left-[9999px] h-0 w-0 opacity-0"
        />
        {error && <p role="alert" className="text-sm text-destructive">{t(`comments.errors.${error}`)}</p>}
        {sent && <p role="status" className="text-sm text-primary">{t("comments.thanks")}</p>}
        <button
          type="submit"
          disabled={sending}
          className="inline-flex items-center gap-2 rounded-full gradient-primary px-5 py-2.5 text-xs font-semibold uppercase tracking-widest text-primary-foreground disabled:opacity-60 cursor-pointer"
        >
          <Send className="h-4 w-4" />
          {sending ? t("comments.sending") : t("comments.submit")}
        </button>
      </form>
    </section>
  )
}
