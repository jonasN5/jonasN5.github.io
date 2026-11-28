# Recettes Familiales

A warm, simple website to gather the recipes we've collected over the years — from grandparents, parents, friends, the internet or elsewhere. No ads, no popups, no accounts. Just the recipes. Bon appétit!

## How it works

New recipes are submitted through a single GitHub issue form, **Recette (texte)**, with just two fields: paste the recipe text, and optionally drop in a photo of the dish (used as the cover image). A GitHub Action picks up the issue, calls **Mistral AI** to extract the recipe, generate filter metadata and translate it into German, English and Spanish (with French as the source), then opens a pull request with the generated JSON.

Each recipe page also has a **tips & comments** section, since recipes often need tweaking. Visitors fill in a small form right on the page: their name (required), Tip or Comment, and the message. No account or login is needed. Entries are stored in a Google Sheet through a Google Apps Script web app (`google-apps-script/Code.gs`) and appear immediately. To moderate, delete the row or set `visible` to `FALSE`. See [Comments setup](#comments-setup).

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

## Comments setup

1. Create a Google Sheet (any name) → **Extensions → Apps Script**.
2. Replace the editor contents with `google-apps-script/Code.gs`, then save.
3. Select the `setup` function and click **Run**. This creates the « Commentaires » tab and asks you to authorise the script.
4. **Deploy → New deployment → Web app**, with **Execute as: Me** and **Who has access: Anyone**. Copy the `/exec` URL.
5. Set `COMMENTS_API_URL` in `src/lib/comments.ts` to that URL and push. The section stays hidden while the URL is empty.

After changing the script: **Deploy → Manage deployments → Edit → Version: New version**. This keeps the same URL.

## License

MIT — see `LICENSE`.
