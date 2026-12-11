<template>
  <main class="viewport-playground">
    <header class="viewport-intro">
      <h1>初始视口</h1>
      <p>切换预设或输入参数，实时查看流程的打开位置和缩放。</p>
    </header>

    <div class="viewport-workspace">
      <aside class="viewport-controls" aria-label="视口参数">
        <fieldset class="viewport-presets">
          <legend>视口预设</legend>
          <div class="viewport-presets__options">
            <button
              v-for="preset in presets"
              :key="preset.label"
              type="button"
              :aria-pressed="matchesViewport(preset.value)"
              @click="applyPreset(preset.value)"
            >
              {{ preset.label }}
            </button>
          </div>
        </fieldset>

        <div class="viewport-fields">
          <fieldset v-for="axis in axes" :key="axis.key" class="viewport-field">
            <legend><code>{{ axis.key }}</code> {{ axis.label }}</legend>
            <div class="viewport-field__inputs">
              <select v-model="draft[axis.key].mode" :aria-label="`${axis.label}模式`">
                <option value="auto">自动</option>
                <option
                  v-for="alignment in axis.alignments"
                  :key="alignment.value"
                  :value="alignment.value"
                >
                  {{ alignment.label }}
                </option>
                <option v-for="mode in amountModes" :key="mode.value" :value="mode.value">
                  {{ mode.label }}
                </option>
              </select>
              <template v-for="mode in amountModes" :key="mode.value">
                <div v-if="draft[axis.key].mode === mode.value" class="viewport-number">
                  <input
                    v-model="draft[axis.key][mode.value]"
                    type="number"
                    inputmode="decimal"
                    step="any"
                    placeholder="自动"
                    :aria-label="`${axis.label}${mode.label}`"
                  />
                  <span aria-hidden="true">{{ mode.unit }}</span>
                </div>
              </template>
            </div>
          </fieldset>

          <div class="viewport-field">
            <label for="viewport-zoom"><code>zoom</code> 缩放</label>
            <div class="viewport-number">
              <input
                id="viewport-zoom"
                v-model="draft.zoom"
                type="number"
                inputmode="decimal"
                step="any"
                placeholder="自动"
                aria-describedby="viewport-zoom-hint"
                :aria-invalid="invalidZoom || undefined"
              />
              <span aria-hidden="true">×</span>
            </div>
            <p id="viewport-zoom-hint" class="viewport-hint" :class="{ 'is-invalid': invalidZoom }">
              {{ invalidZoom ? "请输入大于 0 的数值。" : "0.8 表示 80%，留空自动适配。" }}
            </p>
          </div>
        </div>

        <div class="viewport-value">
          <p>传入的 <code>initialViewport</code></p>
          <pre>{{ JSON.stringify(viewport, null, 2) }}</pre>
        </div>
      </aside>

      <section class="viewport-preview" aria-labelledby="viewport-canvas-heading">
        <header class="viewport-preview__header">
          <div>
            <h2 id="viewport-canvas-heading">流程画布</h2>
            <p><span aria-live="polite">{{ nodes.length }} 个节点</span>，可拖动画布查看。</p>
          </div>
          <div class="viewport-preview__actions">
            <button type="button" class="viewport-preview__add" @click="addNodes">
              增加 4 个节点
            </button>
            <button type="button" @click="reapplyViewport">重新定位</button>
          </div>
        </header>
        <div class="viewport-canvas">
          <Designer
            :id="`viewport-demo-${canvasVersion}`"
            :key="canvasVersion"
            :nodes="nodes"
            :initial-viewport="viewport"
            readonly
          />
        </div>
      </section>
    </div>
  </main>
</template>

<script setup lang="ts">
import { Designer, type WorkflowInitialViewport } from "@bubblesjs/workflow-vue-core";
import { computed, ref } from "vue";
import { createPurchaseBatch, initialPurchaseWorkflow } from "./viewport-workflow";

const axes = [
  {
    key: "x",
    label: "水平位置",
    alignments: [
      { value: "left", label: "靠左" },
      { value: "center", label: "居中" },
      { value: "right", label: "靠右" },
    ],
  },
  {
    key: "y",
    label: "垂直位置",
    alignments: [
      { value: "top", label: "顶部" },
      { value: "center", label: "居中" },
      { value: "bottom", label: "底部" },
    ],
  },
] as const;

const amountModes = [
  { value: "percentage", label: "百分比", unit: "%" },
  { value: "pixels", label: "像素", unit: "px" },
] as const;
type Alignment = (typeof axes)[number]["alignments"][number]["value"];
type AmountMode = (typeof amountModes)[number]["value"];
type AxisValue = WorkflowInitialViewport["x"] | WorkflowInitialViewport["y"];
interface AxisDraft {
  mode: Alignment | AmountMode | "auto";
  percentage: number | "";
  pixels: number | "";
}

const initialViewport = { x: "center", y: "top", zoom: 0.8 } as const;
const presets: { label: string; value: WorkflowInitialViewport }[] = [
  { label: "自动适配", value: {} },
  { label: "顶部居中", value: initialViewport },
  { label: "右下对齐", value: { x: "right", y: "bottom", zoom: 0.8 } },
  { label: "百分比定位", value: { x: "25%", y: "15%", zoom: 0.65 } },
  { label: "像素偏移", value: { x: 160, y: 32, zoom: 0.8 } },
];

const draft = ref(createDraft(initialViewport));
const nodes = ref([...initialPurchaseWorkflow]);
const canvasVersion = ref(0);
let batchNumber = 0;

const invalidZoom = computed(
  () => draft.value.zoom !== "" && (!Number.isFinite(draft.value.zoom) || draft.value.zoom <= 0),
);
const viewport = computed<WorkflowInitialViewport>(() => ({
  x: resolveAxis(draft.value.x, axes[0].alignments),
  y: resolveAxis(draft.value.y, axes[1].alignments),
  zoom: draft.value.zoom === "" || invalidZoom.value ? undefined : draft.value.zoom,
}));

function hasAmount(mode: AxisDraft["mode"]): mode is AmountMode {
  return mode === "percentage" || mode === "pixels";
}

function resolveAxis<T extends Alignment>(
  axis: AxisDraft,
  alignments: readonly { value: T }[],
): T | number | `${number}%` | undefined {
  if (!hasAmount(axis.mode)) return alignments.find(({ value }) => value === axis.mode)?.value;

  const amount = axis[axis.mode];
  if (amount === "" || !Number.isFinite(amount)) return undefined;
  return axis.mode === "percentage" ? `${amount}%` : amount;
}

function isPercentage(value: AxisValue): value is `${number}%` {
  return typeof value === "string" && value.endsWith("%");
}

function createAxisDraft(value: AxisValue, pixels: number): AxisDraft {
  if (typeof value === "number") return { mode: "pixels", percentage: 50, pixels: value };
  if (isPercentage(value)) {
    return { mode: "percentage", percentage: Number(value.slice(0, -1)), pixels };
  }
  return { mode: value ?? "auto", percentage: 50, pixels };
}

function createDraft(value: WorkflowInitialViewport) {
  return {
    x: createAxisDraft(value.x, 160),
    y: createAxisDraft(value.y, 32),
    zoom: value.zoom ?? ("" as const),
  };
}

function matchesViewport(value: WorkflowInitialViewport) {
  const current = viewport.value;
  return current.x === value.x && current.y === value.y && current.zoom === value.zoom;
}

function applyPreset(value: WorkflowInitialViewport) {
  if (matchesViewport(value)) reapplyViewport();
  draft.value = createDraft(value);
}

function reapplyViewport() {
  canvasVersion.value++;
}

function addNodes() {
  batchNumber++;
  nodes.value.splice(-1, 0, ...createPurchaseBatch(batchNumber));
}
</script>

<style scoped>
.viewport-playground {
  --viewport-ink: #24344d;
  --viewport-muted: #53637b;
  --viewport-line: #dce4ef;
  --viewport-accent: #325ed1;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  min-height: 100%;
  color: var(--viewport-ink);
  font:
    14px/1.5 system-ui,
    sans-serif;
}

.viewport-intro {
  padding: 18px 20px;
  border-bottom: 1px solid var(--viewport-line);
}

.viewport-intro h1 {
  font-size: 22px;
}

.viewport-intro p {
  margin-top: 4px;
  color: var(--viewport-muted);
}

.viewport-workspace {
  display: grid;
  grid-template-columns: 290px minmax(0, 1fr);
  min-height: 520px;
}

.viewport-controls {
  display: grid;
  align-content: start;
  gap: 20px;
  min-width: 0;
  padding: 18px 20px;
  border-right: 1px solid var(--viewport-line);
}

.viewport-controls fieldset {
  min-width: 0;
  border: 0;
}

.viewport-controls legend,
.viewport-field > label {
  margin-bottom: 6px;
  font-weight: 600;
}

.viewport-presets__options,
.viewport-field__inputs {
  display: flex;
  gap: 6px;
}

.viewport-presets__options {
  flex-wrap: wrap;
}

.viewport-fields {
  display: grid;
  gap: 12px;
}

.viewport-field > label {
  display: block;
}

.viewport-field select,
.viewport-number,
.viewport-playground button {
  min-height: 36px;
  border: 1px solid var(--viewport-line);
  border-radius: 5px;
  background: #fff;
  color: inherit;
  font: inherit;
}

.viewport-field select {
  flex: 1 1 6rem;
  min-width: 0;
  padding-inline: 8px;
}

.viewport-number {
  display: flex;
  flex: 1 1 7rem;
  align-items: center;
  min-width: 0;
  padding-inline: 8px;
}

.viewport-number input {
  width: 100%;
  min-width: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
}

.viewport-number span,
.viewport-hint,
.viewport-value p {
  color: var(--viewport-muted);
  font-size: 12px;
}

.viewport-hint {
  margin-top: 4px;
}

.viewport-hint.is-invalid {
  color: #a02929;
}

.viewport-playground button {
  padding: 4px 10px;
  cursor: pointer;
}

.viewport-playground button:hover,
.viewport-playground button[aria-pressed="true"] {
  border-color: #adc0f1;
  background: #edf2ff;
  color: var(--viewport-accent);
}

.viewport-playground :is(button, select):focus-visible,
.viewport-number:focus-within {
  outline: 2px solid var(--viewport-accent);
  outline-offset: 2px;
}

.viewport-number input:focus-visible {
  outline: 0;
}

.viewport-value {
  min-width: 0;
  border-top: 1px solid var(--viewport-line);
  padding-top: 12px;
}

.viewport-value pre {
  margin-top: 4px;
  overflow: auto;
  font-size: 13px;
}

.viewport-preview {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  min-width: 0;
}

.viewport-preview__header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border-bottom: 1px solid var(--viewport-line);
}

.viewport-preview__header h2 {
  font-size: 15px;
}

.viewport-preview__header p {
  color: var(--viewport-muted);
  font-size: 12px;
}

.viewport-preview__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.viewport-preview__actions .viewport-preview__add {
  border-color: #adc0f1;
  color: var(--viewport-accent);
  font-weight: 600;
}

.viewport-canvas {
  min-height: 0;
  background: #f5f8fc radial-gradient(#cfd9e7 1px, transparent 1px) 0 0 / 18px 18px;
}

@media (max-width: 760px) {
  .viewport-workspace {
    grid-template-columns: minmax(0, 1fr);
    min-height: 0;
  }

  .viewport-controls {
    gap: 14px;
    border-right: 0;
    border-bottom: 1px solid var(--viewport-line);
  }

  .viewport-controls,
  .viewport-intro {
    padding: 12px 16px;
  }

  .viewport-fields {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .viewport-fields > div {
    grid-column: 1 / -1;
  }

  .viewport-value pre {
    white-space: pre-wrap;
  }

  .viewport-preview {
    min-height: max(330px, 52svh);
  }
}
</style>
