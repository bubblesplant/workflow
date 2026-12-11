import { createApp } from "vue";
import App from "./App.vue";
import { router } from "./router";
import "@bubblesjs/workflow-vue-history/style.css";
import "@bubblesjs/workflow-vue-core/style.css";
import "./style.css";

createApp(App).use(router).mount("#app");
