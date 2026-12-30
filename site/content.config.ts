import { defineCollection, defineContentConfig } from "@nuxt/content"
import { z } from "zod"

export default defineContentConfig({
  collections: {
    docs: defineCollection({
      type: "page",
      source: "**/*.md",
      schema: z.object({
        title: z.string(),
        description: z.string().optional(),
        section: z.enum(["Guide", "Tokens", "Utilities", "Recipes"]).optional(),
        lead: z.string().optional(),
      }),
    }),
  },
})
