# AGENTS.md

Guidance for AI coding assistants (Mistral's Le Chat / Codestral / aider / Continue / Cursor / etc.) working in this repository.

## Project overview

Recettes Familiales is a family-recipe cookbook web app built with React 19, TypeScript, Vite, and Tailwind CSS v4. It deploys to GitHub Pages as the user site `https://jonasn5.github.io/` (repo: `jonasN5/jonasN5.github.io`, Vite `base: "/"`). Recipe data is static JSON served from `public/data/recipes/`. There is no runtime backend.

## Commands

- Dev server: `npm run dev`
- Build: `npm run build` (runs `tsc -b && vite build`)
- Lint: `npm run lint`
- Run tests: `npm run test`
- Validate recipes only: `npm run validate:recipes`

## Architecture

### Routing & data

`react-router-dom` with `HashRouter` (GitHub Pages-friendly). Routes: `/`, `/recipes`, `/recipe/:slug`, `/about`. Every page fetches JSON at runtime using `import.meta.env.BASE_URL` as prefix.

- `public/data/recipes/index.json` — array of recipe summaries
- `public/data/recipes/{slug}.json` — full recipe detail
- `public/images/recipes/{slug}/cover.{jpg,svg}` — cover image
- `public/data/comments/{slug}.json` — reader tips/comments (`RecipeComment[]`, optional; a 404 means none)

### Schema invariants

- Recipe types live in `src/types/recipe.ts`; Zod schemas in `src/lib/recipeSchema.ts`.
- The canonical difficulty enum is `"Facile" | "Moyen" | "Difficile"`. UI translates these via `difficulties.*` keys.
- Canonical category names are French (`Entrées`, `Plats`, `Desserts`, ...) and translated via `categories.*` keys. The GitHub issue template, `scripts/lib/schema.mjs`, `src/lib/categories.ts` and the category images in `src/pages/HomePage.tsx` must stay in sync.
- Base recipe language is French; translations live under `translations.de`, `translations.en` and `translations.es`. UI languages match (fr is default).
- All 5–15 tags per recipe are in French (canonical); they're translated via `tags.*` keys.

### Components

- `src/components/ui/` — shadcn/ui-style primitives
- `src/components/` — app components (Layout, RecipeCard, RecipeGrid, SearchBar, FilterDrawer)
- `src/pages/` — route-level pages
- `src/lib/` — utilities (recipe schema, categories sort, localize helper)

### Path alias

`@/` maps to `./src/` (see `tsconfig.app.json` and `vite.config.ts`).

## Recipe intake pipeline (Mistral-powered)

`.github/workflows/add-recipe-mistral.yml` listens to `issues: [opened, labeled, edited]`. When an issue is labelled `recipe-submission`, it runs `node scripts/add-recipe.mjs`, which:

1. Reads the issue payload from `$GITHUB_EVENT_PATH`.
2. Parses the single issue form, « Recette (texte) » (`.github/ISSUE_TEMPLATE/recette.yml`): the pasted text goes to Mistral (`scripts/lib/extract-text.mjs`), the optional photo becomes the cover.
3. Calls Mistral AI via the `@mistralai/mistralai` SDK with a strict JSON schema matching `RecipeDetailSchema`.
4. Generates DE, EN and ES translations (one Mistral call per language).
5. Writes `public/data/recipes/{slug}.json`, updates `index.json`, and sets the cover: the photo attached to the issue ("Photo du plat" field, GitHub-hosted uploads only, see `scripts/lib/cover-upload.mjs`), else Unsplash if `UNSPLASH_ACCESS_KEY` is set, else a placeholder.
6. Pushes a branch `recipe/{slug}` and opens a PR.

Per-model choices (configurable via env vars on the workflow):

- `MISTRAL_MODEL_TEXT` — default `mistral-small-latest` (structured extraction, translation)

Secrets required: `MISTRAL_API_KEY`. Optional: `UNSPLASH_ACCESS_KEY`.

## Reader tips & comments

`src/components/RecipeComments.tsx` (on `RecipePage`) lists `public/data/comments/{slug}.json`, with tips first, and links to the issue form `.github/ISSUE_TEMPLATE/commentaire.yml` with `recette={slug}` pre-filled (`src/lib/comments.ts`). Issues labelled `recipe-comment` trigger `.github/workflows/add-comment.yml` → `scripts/add-comment.mjs` (parsing/validation in `scripts/lib/comments.mjs`; name required, ≤ 60 chars; message ≤ 2000 chars). The workflow commits straight to `main`, dispatches `deploy.yml` (a `GITHUB_TOKEN` push triggers nothing else), replies on the issue and closes it. Editing the issue updates the entry, since entries are keyed by issue number. The form headings and `HEADINGS` in `scripts/lib/comments.mjs` must stay in sync.

## Known gaps

- **No `@mistral` PR coding assistant** equivalent to `claude-pr-comment.yml`. Mistral has no first-party GitHub Action matching `anthropics/claude-code-action`; if you need one, a community action wrapping `mistral-small-latest` can be added later.
- **`GITHUB_TOKEN` can't trigger downstream workflows.** PRs opened by the intake bot won't auto-run CI. Swap for a PAT if you need that.
- **Mistral free-tier limits shift.** Keep the model name configurable via env var so the pipeline can fall back to an open-weight model if the free tier tightens.

## House style

- No comments explaining *what* code does — names are enough. Only comment the *why* for non-obvious constraints.
- No trailing "I have now done X" summaries in commit messages or PR bodies — describe what and why.
- Use the existing Zod schemas (`RecipeDetailSchema`, `RecipeIndexSchema`) as the single source of truth for recipe shape; don't duplicate the schema in prompts or elsewhere.
