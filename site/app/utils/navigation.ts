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
    match: path => path.startsWith("/tokens"),
  },
  {
    label: "Utilities",
    to: "/utilities/focus-ring",
    match: path => path.startsWith("/utilities"),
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

export const suggestedSearchItems = [
  { title: "Semantic tokens", path: "/tokens/semantic", group: "Tokens" },
  { title: "Colors", path: "/tokens/colors", group: "Tokens" },
  { title: "Typography", path: "/tokens/typography", group: "Tokens" },
  { title: "Motion", path: "/tokens/motion", group: "Tokens" },
  { title: "Getting started", path: "/guide/getting-started", group: "Guide" },
] as const
