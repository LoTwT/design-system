import type { Theme } from "vitepress"
import DefaultTheme from "vitepress/theme-without-fonts"
import ColorSwatchGrid from "./components/ColorSwatchGrid.vue"
import EffectsMotionCallout from "./components/EffectsMotionCallout.vue"
import FontRoleSpecimen from "./components/FontRoleSpecimen.vue"
import HomeLanding from "./components/HomeLanding.vue"
import MotionMicroDemos from "./components/MotionMicroDemos.vue"
import MotionPatternDemos from "./components/MotionPatternDemos.vue"
import MotionPlayground from "./components/MotionPlayground.vue"
import MotionTabPanel from "./components/MotionTabPanel.vue"
import ScrollbarDemo from "./components/ScrollbarDemo.vue"
import SemanticRoleGrid from "./components/SemanticRoleGrid.vue"
import TokenPreview from "./components/TokenPreview.vue"
import ThemeOverview from "./components/theme-overview/ThemeOverview.vue"
import TypeScale from "./components/TypeScale.vue"
import "./style.css"

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component("ColorSwatchGrid", ColorSwatchGrid)
    app.component("EffectsMotionCallout", EffectsMotionCallout)
    app.component("FontRoleSpecimen", FontRoleSpecimen)
    app.component("HomeLanding", HomeLanding)
    app.component("MotionMicroDemos", MotionMicroDemos)
    app.component("MotionPatternDemos", MotionPatternDemos)
    app.component("MotionPlayground", MotionPlayground)
    app.component("MotionTabPanel", MotionTabPanel)
    app.component("ScrollbarDemo", ScrollbarDemo)
    app.component("SemanticRoleGrid", SemanticRoleGrid)
    app.component("TokenPreview", TokenPreview)
    app.component("ThemeOverview", ThemeOverview)
    app.component("TypeScale", TypeScale)
  },
} satisfies Theme
