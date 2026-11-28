// Saves a tip/comment from a "recipe-comment" issue into public/data/comments/{slug}.json.
// Git commit/push, deploy dispatch and the issue reply are done by the workflow
// (.github/workflows/add-comment.yml) using the outputs written here.
import { readFile, writeFile, access, appendFile, mkdir } from "node:fs/promises"
import { resolve } from "node:path"
import { parseCommentIssue, upsertComment } from "./lib/comments.mjs"

const ROOT = resolve(process.cwd())

async function output(key, value) {
  const line = value.includes("\n") ? `${key}<<__EOF__\n${value}\n__EOF__\n` : `${key}=${value}\n`
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, line)
  else process.stdout.write(line)
}

async function main() {
  const event = JSON.parse(await readFile(process.env.GITHUB_EVENT_PATH, "utf8"))
  const issue = event.issue
  if (!issue) throw new Error("No issue in event payload")

  const parsed = parseCommentIssue(issue)
  if (parsed.error) {
    await output("status", "invalid")
    await output("message", parsed.error)
    return
  }
  const { slug, entry } = parsed

  try {
    await access(resolve(ROOT, "public/data/recipes", `${slug}.json`))
  } catch {
    await output("status", "invalid")
    await output("message", `Aucune recette ne correspond à « ${slug} ». Utilisez le bouton « Laisser un conseil » sur la page de la recette.`)
    return
  }

  const dir = resolve(ROOT, "public/data/comments")
  const file = resolve(dir, `${slug}.json`)
  let list = []
  try {
    list = JSON.parse(await readFile(file, "utf8"))
  } catch { /* first comment for this recipe */ }

  await mkdir(dir, { recursive: true })
  await writeFile(file, JSON.stringify(upsertComment(list, entry), null, 2) + "\n")
  console.log(`Saved ${entry.kind} #${entry.id} by ${entry.name} on ${slug}`)
  await output("status", "ok")
  await output("slug", slug)
  await output("kind", entry.kind)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
