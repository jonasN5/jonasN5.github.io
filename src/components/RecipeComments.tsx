import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { Lightbulb, MessageCircle, MessageSquarePlus } from "lucide-react"
import type { RecipeComment } from "@/types/recipe"
import { newCommentUrl } from "@/lib/comments"

const BASE = import.meta.env.BASE_URL

function isComment(c: unknown): c is RecipeComment {
  if (!c || typeof c !== "object") return false
  const o = c as Record<string, unknown>
  return typeof o.name === "string" && typeof o.text === "string" && typeof o.date === "string"
    && (o.kind === "tip" || o.kind === "comment")
}

export function RecipeComments({ slug, title }: { slug: string; title: string }) {
  const { t, i18n } = useTranslation()
  const [comments, setComments] = useState<RecipeComment[]>([])

  useEffect(() => {
    let cancelled = false
    fetch(`${BASE}data/comments/${slug}.json`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!cancelled) setComments(Array.isArray(data) ? data.filter(isComment) : [])
      })
      .catch(() => { if (!cancelled) setComments([]) })
    return () => { cancelled = true }
  }, [slug])

  // Tips first (they change how you cook the recipe), newest first within each kind.
  const sorted = [...comments].sort((a, b) =>
    a.kind === b.kind ? b.date.localeCompare(a.date) : a.kind === "tip" ? -1 : 1
  )
  const formatDate = (iso: string) => {
    const d = new Date(iso)
    return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(i18n.language, { day: "numeric", month: "long", year: "numeric" })
  }

  return (
    <section aria-labelledby="comments-title" className="mb-8 max-w-4xl mx-auto print:hidden">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <h2 id="comments-title" className="font-headline text-xl font-bold tracking-[-0.02em] text-primary">
          {t("comments.title")}
          {comments.length > 0 && <span className="ml-2 text-sm font-normal text-muted-foreground">({comments.length})</span>}
        </h2>
        <a
          href={newCommentUrl(slug, title)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full gradient-primary px-4 py-2 text-xs font-semibold uppercase tracking-widest text-primary-foreground"
        >
          <MessageSquarePlus className="h-4 w-4" />
          {t("comments.add")}
        </a>
      </div>

      {sorted.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("comments.empty")}</p>
      ) : (
        <ul className="space-y-3">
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
      <p className="mt-3 text-xs text-muted-foreground">{t("comments.howItWorks")}</p>
    </section>
  )
}
