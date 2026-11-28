const REPO_URL = "https://github.com/jonasN5/jonasN5.github.io"

/** GitHub issue form (.github/ISSUE_TEMPLATE/commentaire.yml) pre-filled for this recipe. */
export function newCommentUrl(slug: string, title: string) {
  const params = new URLSearchParams({
    template: "commentaire.yml",
    recette: slug,
    title: `[Commentaire] ${title}`,
  })
  return `${REPO_URL}/issues/new?${params}`
}
