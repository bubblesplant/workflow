<template>
  <div class="playground-shell">
    <header class="playground-header">
      <span class="playground-title">Workflow Playground</span>
      <nav class="playground-menu" aria-label="组件演示">
        <RouterLink v-for="item in menuItems" :key="item.path" :to="item.path">
          {{ item.label }}
        </RouterLink>
      </nav>
    </header>
    <div class="playground-content">
      <RouterView v-slot="{ Component }">
        <KeepAlive>
          <component :is="Component" />
        </KeepAlive>
      </RouterView>
    </div>
  </div>
</template>

<script setup lang="ts">
import { RouterLink, RouterView } from "vue-router";

const menuItems = [
  { path: "/", label: "流程设计器" },
  { path: "/history", label: "流程记录1" },
  { path: "/viewport", label: "视口演示" },
] as const;
</script>

<style scoped>
.playground-shell {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  height: 100%;
  background: #fff;
}

.playground-header {
  display: flex;
  align-items: center;
  gap: 28px;
  padding: 12px 20px;
  border-bottom: 1px solid #e5e9f0;
  color: #465675;
  font:
    14px/1.6 system-ui,
    sans-serif;
}

.playground-title {
  font-size: 15px;
  font-weight: 600;
}

.playground-menu {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.playground-menu a {
  padding: 7px 14px;
  border-radius: 6px;
  color: #65748b;
  font: inherit;
  text-align: center;
  text-decoration: none;
  white-space: nowrap;
}

.playground-menu a:hover {
  background: #f4f6fa;
}

.playground-menu a[aria-current="page"] {
  background: #edf2ff;
  color: #325ed1;
}

.playground-menu a:focus-visible {
  outline: 2px solid #5075dc;
  outline-offset: 3px;
}

.playground-content {
  min-width: 0;
  min-height: 0;
  overflow: auto;
}

@media (max-width: 760px) {
  .playground-header {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
    padding: 12px 16px;
  }

  .playground-menu a {
    flex: 1;
    padding-inline: 8px;
  }
}
</style>
