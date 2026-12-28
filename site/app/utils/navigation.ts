export interface NavItem {
  label: string
  to: string
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

export interface TopNavItem extends NavItem {
  match: (path: string) => boolean
}

export const topNavItems: TopNavItem[] = [
  {
    label: "Guide",
    to: "/guide/getting-started",
    match: path => path.startsWith("/guide") || path === "/fonts",
  },
  {
    label: "Tokens",
    to: "/tokens/semantic",
    match: path => path.startsWith("/tokens") || path.startsWith("/utilities"),
  },
  {
    label: "Recipes",
    to: "/recipes",
    match: path => path.startsWith("/recipes"),
  },
]

export const docsSidebarGroups: NavGroup[] = [
  {
    label: "Guide",
    items: [
      { label: "Getting started", to: "/guide/getting-started" },
      { label: "Theme overview", to: "/guide/theme-overview" },
      { label: "Package contract", to: "/guide/package-contract" },
      { label: "Bundled fonts", to: "/fonts" },
    ],
  },
  {
    label: "Tokens",
    items: [
      { label: "Semantic tokens", to: "/tokens/semantic" },
      { label: "Colors", to: "/tokens/colors" },
      { label: "Typography", to: "/tokens/typography" },
      { label: "Spacing & sizing", to: "/tokens/spacing" },
      { label: "Effects & radii", to: "/tokens/effects" },
      { label: "Motion", to: "/tokens/motion" },
    ],
  },
  {
    label: "Utilities",
    items: [
      { label: "Focus ring", to: "/utilities/focus-ring" },
      { label: "Scrollbar", to: "/utilities/scrollbar" },
      { label: "Touch target", to: "/utilities/touch-target" },
    ],
  },
]

export const recipesSidebarGroups: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { label: "All recipes", to: "/recipes" },
      { label: "Using with other frameworks", to: "/recipes/other-frameworks" },
    ],
  },
  {
    label: "Pure CSS",
    items: [
      { label: "Card & surface", to: "/recipes/card" },
      { label: "Badge & kbd", to: "/recipes/badge" },
    ],
  },
  {
    label: "Forms",
    items: [
      { label: "Button", to: "/recipes/button" },
      { label: "Field & input", to: "/recipes/field" },
      { label: "Checkbox, radio & switch", to: "/recipes/selection" },
    ],
  },
  {
    label: "Overlays & structure",
    items: [
      { label: "Dialog", to: "/recipes/dialog" },
      { label: "Drawer", to: "/recipes/drawer" },
      { label: "Popover & tooltip", to: "/recipes/popover" },
      { label: "Tabs", to: "/recipes/tabs" },
    ],
  },
]

export const mobileDrawerGroups: NavGroup[] = [
  ...docsSidebarGroups,
  {
    label: "Recipes (copy-paste)",
    items: [
      { label: "All recipes", to: "/recipes" },
      { label: "Other frameworks", to: "/recipes/other-frameworks" },
      { label: "Card & surface", to: "/recipes/card" },
      { label: "Badge & kbd", to: "/recipes/badge" },
      { label: "Button", to: "/recipes/button" },
      { label: "Field & input", to: "/recipes/field" },
      { label: "Checkbox, radio & switch", to: "/recipes/selection" },
      { label: "Dialog", to: "/recipes/dialog" },
      { label: "Drawer", to: "/recipes/drawer" },
      { label: "Popover & tooltip", to: "/recipes/popover" },
      { label: "Tabs", to: "/recipes/tabs" },
    ],
  },
]

export const suggestedSearchItems = [
  { title: "Semantic tokens", path: "/tokens/semantic", group: "Tokens" },
  { title: "Colors", path: "/tokens/colors", group: "Tokens" },
  { title: "Typography", path: "/tokens/typography", group: "Tokens" },
  { title: "Dialog", path: "/recipes/dialog", group: "Recipes" },
  { title: "Getting started", path: "/guide/getting-started", group: "Guide" },
] as const
