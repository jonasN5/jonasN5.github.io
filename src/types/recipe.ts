export interface RecipeTranslation {
  title?: string
  description?: string
  tags?: string[]
  ingredients?: { group?: string; items: string[] }[]
  steps?: { text: string; image?: string }[]
  tips?: string[]
  history?: string
}

export interface ImageCredit {
  author?: string
  url?: string
}

export interface RecipeImages {
  cover: string
  web: string
}

export type RecipeOrigin =
  | "none"
  | "famille"
  | "amis"
  | "grand-mere"
  | "grand-pere"
  | "internet"
  | "livre"

export interface RecipeSummary {
  slug: string
  title: string
  description: string
  images: RecipeImages
  imageCredit?: ImageCredit
  prepTime: number
  cookTime: number
  servings: number
  difficulty: "Facile" | "Moyen" | "Difficile"
  category: string
  tags: string[]
  origin?: RecipeOrigin
  stepCount?: number
  ingredientCount?: number
  translations?: { [lang: string]: Pick<RecipeTranslation, "title" | "description" | "tags"> }
}

export interface RecipeOriginalSource {
  type: "pdf" | "image" | "text" | "url"
  data: string
}

export interface RecipeDetail extends RecipeSummary {
  ingredients: { group?: string; items: string[] }[]
  steps: { text: string; image?: string }[]
  tips?: string[]
  history?: string
  source?: string
  originalSource?: RecipeOriginalSource
  translations?: { [lang: string]: RecipeTranslation }
}

/** Tip or comment left by a reader (public/data/comments/{slug}.json), via the commentaire.yml issue form. */
export interface RecipeComment {
  /** GitHub issue number it came from */
  id: number
  kind: "tip" | "comment"
  name: string
  text: string
  /** ISO date */
  date: string
}
