import { createRouter, createWebHashHistory } from "vue-router";

export const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    { path: "/", component: () => import("./views/DesignerPlayground.vue") },
    { path: "/history", component: () => import("./views/HistoryPlayground.vue") },
    { path: "/viewport", component: () => import("./views/ViewportPlayground.vue") },
    { path: "/:pathMatch(.*)*", redirect: "/" },
  ],
});
