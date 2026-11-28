# Recettes Familiales

A warm, simple website to gather the recipes we've collected over the years — from grandparents, parents, friends, the internet or elsewhere. No ads, no popups, no accounts. Just the recipes. Bon appétit!

## How it works

New recipes are submitted through a single GitHub issue form, **Recette (texte)**, with just two fields: paste the recipe text, and optionally drop in a photo of the dish (used as the cover image). A GitHub Action picks up the issue, calls **Mistral AI** to extract the recipe, generate filter metadata and translate it into German, English and Spanish (with French as the source), then opens a pull request with the generated JSON.

Each recipe page also has a **tips & comments** section, since recipes often need tweaking. The « Laisser un conseil » button opens a short issue form (**Conseil ou commentaire**): the person's name (required), Tip or Comment, and the message. A GitHub Action saves the entry to `public/data/comments/{slug}.json`, redeploys the site and closes the issue, and the entry appears on the recipe page within a minute or two. Posting needs a free GitHub account. To remove an entry, delete it from that JSON file.

<details>
<summary>Tech details</summary>

Built with **React 19**, **TypeScript**, **Vite**, and **Tailwind CSS v4**. Deployed to GitHub Pages.

- Routing via `react-router-dom` with `HashRouter` for GitHub Pages compatibility
- Recipe data is static JSON served from `public/data/recipes/`
- Fuzzy search with **Fuse.js**
- Animations with **Motion**
- UI primitives from **shadcn/ui** (`class-variance-authority` + `tailwind-merge`)
- i18n in French (default), German, English and Spanish
- Recipe intake pipeline powered by **Mistral AI** (see `scripts/` and `.github/workflows/add-recipe-mistral.yml`)

```bash
npm run dev      # dev server
npm run build    # production build
npm run test     # run tests
npm run lint     # lint
```

</details>

## Configuration

Two GitHub Actions secrets drive the recipe intake pipeline:

- `MISTRAL_API_KEY` (required) — create one at <https://console.mistral.ai/> and set it with `gh secret set MISTRAL_API_KEY`.
- `UNSPLASH_ACCESS_KEY` (optional) — if provided, the pipeline will search Unsplash for a cover photo; otherwise it falls back to a placeholder.

## License

MIT — see `LICENSE`.
