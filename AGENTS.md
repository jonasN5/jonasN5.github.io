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

`src/components/RecipeComments.tsx` (on `RecipePage`) shows the tips/comments for a recipe, with tips first, and an in-page form: name (required, ≤ 60 chars, remembered in localStorage), Tip/Comment, message (≤ 2000 chars), plus a hidden honeypot field. The backend is a Google Apps Script web app bound to a Google Sheet (`google-apps-script/Code.gs`): `GET ?recette={slug}` returns `{ ok, comments }`, and `POST` (a JSON body sent as `text/plain` to avoid a CORS preflight) validates the entry, appends a row and returns `{ ok, comment }` or `{ ok: false, error }`. The script also checks the slug against the live `index.json` and caps posts at 30 per hour for the whole site. The URL lives in `COMMENTS_API_URL` (`src/lib/comments.ts`); when it is empty the section is not rendered. Error codes returned by the script must match the `comments.errors.*` i18n keys. The script is deployed by hand (see README); editing `Code.gs` in the repo does not redeploy it.

## Known gaps

- **No `@mistral` PR coding assistant** equivalent to `claude-pr-comment.yml`. Mistral has no first-party GitHub Action matching `anthropics/claude-code-action`; if you need one, a community action wrapping `mistral-small-latest` can be added later.
- **`GITHUB_TOKEN` can't trigger downstream workflows.** PRs opened by the intake bot won't auto-run CI. Swap for a PAT if you need that.
- **Mistral free-tier limits shift.** Keep the model name configurable via env var so the pipeline can fall back to an open-weight model if the free tier tightens.

## House style

- No comments explaining *what* code does — names are enough. Only comment the *why* for non-obvious constraints.
- No trailing "I have now done X" summaries in commit messages or PR bodies — describe what and why.
- Use the existing Zod schemas (`RecipeDetailSchema`, `RecipeIndexSchema`) as the single source of truth for recipe shape; don't duplicate the schema in prompts or elsewhere.
