<script setup lang="ts">
import { computed } from "vue"
import typographyCss from "../../../../packages/theme/src/foundation/typography.css?raw"
import { byPrefix, parseTokens } from "./token-utils"

interface RoleMeta {
  name: string
  role: string
  stackLabel: string
  sampleSize: string
  latinSample: string
  cjkSample: string
  latinWeight: number
  cjkWeight: number
  mono?: boolean
}

const roleMetadata: Record<string, Omit<RoleMeta, "name">> = {
  "font-display": {
    role: "Page titles, nav, hero text, chips, compact UI labels",
    stackLabel: "Bricolage Grotesque + LXGW WenKai Opt-In (400 / 500)",
    sampleSize: "var(--text-xl)",
    latinSample: "Paper & Ink",
    cjkSample: "纸墨设计系统",
    latinWeight: 700,
    cjkWeight: 500,
  },
  "font-sans": {
    role: "Body copy and regular UI text",
    stackLabel: "system-ui + LXGW WenKai Opt-In (400 / 500)",
    sampleSize: "var(--text-base)",
    latinSample: "Calm interfaces keep spacing and contrast steady",
    cjkSample: "清晰克制的界面正文",
    latinWeight: 400,
    cjkWeight: 400,
  },
  "font-reading": {
    role: "Long-form reading body and headings (65ch · 1.7)",
    stackLabel: "Literata + LXGW WenKai Opt-In (400 / 500)",
    sampleSize: "var(--text-md)",
    latinSample: "Long-form essays breathe at 65ch measure",
    cjkSample: "长文阅读保持 1.7 行高节奏",
    latinWeight: 400,
    cjkWeight: 400,
  },
  "font-mono": {
    role: "Code, dates, metadata, technical labels",
    stackLabel: "Space Mono (400 / 700) + LXGW WenKai Opt-In",
    sampleSize: "var(--text-sm)",
    latinSample: "--duration-relaxed: 340ms;",
    cjkSample: "/* 舒缓入场 */",
    latinWeight: 400,
    cjkWeight: 400,
    mono: true,
  },
}

const fontRoles = computed(() => {
  const tokens = byPrefix(parseTokens(typographyCss), "font-").filter(
    token => !token.name.startsWith("font-weight-"),
  )
  return tokens.map((token) => {
    const meta = roleMetadata[token.name]
    return {
      token,
      ...meta,
    }
  })
})
</script>

<template>
  <section class="frs-list" aria-label="Font family live specimens">
    <article
      v-for="item in fontRoles"
      :key="item.token.name"
      class="frs-card min-w-0"
      :data-font-role="item.token.name"
    >
      <div class="frs-meta min-w-0">
        <div class="frs-token" translate="no">--{{ item.token.name }}</div>
        <p class="frs-role">{{ item.role }}</p>
      </div>
      <div class="frs-specimen min-w-0">
        <p
          class="frs-sample min-w-0 break-words"
          :style="{
            fontFamily: `var(--${item.token.name})`,
            fontSize: item.sampleSize,
          }"
        >
          <span :style="{ fontWeight: item.latinWeight }">{{ item.latinSample }}</span>
          <template v-if="item.mono">
            {{ " " }}<span class="frs-cjk frs-comment" :style="{ fontWeight: item.cjkWeight }">{{ item.cjkSample }}</span>
          </template>
          <template v-else>
            {{ " " }}<span class="frs-cjk-group"><span class="frs-sep" aria-hidden="true">·</span> <span class="frs-cjk" :style="{ fontWeight: item.cjkWeight }">{{ item.cjkSample }}</span></span>
          </template>
        </p>
        <div class="frs-stack min-w-0 break-words" translate="no">{{ item.stackLabel }}</div>
      </div>
    </article>
  </section>
</template>

<style scoped>
.frs-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  margin-block: var(--spacing-4) var(--spacing-6);
}

.frs-card {
  display: grid;
  grid-template-columns: 12.5rem minmax(0, 1fr);
  gap: var(--spacing-4);
  align-items: center;
  padding: var(--spacing-4) var(--spacing-5);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
}

.frs-token {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-accent);
}

.frs-role {
  margin: var(--spacing-1) 0 0;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

.frs-sample {
  margin: 0;
  line-height: 1.45;
  color: var(--text-primary);
}

.frs-cjk-group {
  display: inline-block;
}

.frs-cjk {
  font-synthesis: none;
}

.frs-comment {
  color: var(--color-syntax-comment);
}

.frs-sep {
  color: var(--text-muted);
}

.frs-stack {
  margin-top: var(--spacing-2);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
}

@media (max-width: 639px) {
  .frs-card {
    grid-template-columns: 1fr;
    gap: var(--spacing-2);
    padding: var(--spacing-3) var(--spacing-4);
  }
}
</style>
