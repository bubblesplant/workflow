<template>
  <div class="index-container">
    <VueFlow
      :nodes="renderNodes"
      :edges="renderEdges"
      :id="id"
      :fit-view-on-init="false"
      :style="{ opacity: appliedViewport || renderNodes.length === 0 ? undefined : 0 }"
      :delete-key-code="null"
      :nodes-draggable="false"
      :nodes-connectable="false"
      :edges-updatable="false"
      :elements-selectable="!readonly"
      :nodes-focusable="!readonly"
      :edges-focusable="!readonly"
    >
      <template #[`node-${WORKFLOW_NODE_SLOT}`]="nodeProps">
        <Node
          :data="nodeProps.data"
          :readonly="readonly"
          :deletable="canDeleteNode(nodesData, nodeProps.id)"
          :addable-node-types="addableNodeTypes"
          :allow-exit-loop="isInsideLoop(nodesData, nodeProps.id)"
          @add-node="handleAddNode(nodeProps.id, $event)"
          @add-branch="handleAddBranch(nodeProps.id)"
          @delete="handleDelete(nodeProps.id)"
          @click="handleNodeClick(nodeProps.id)"
        />
      </template>
      <template #[`edge-${WORKFLOW_NODE_SLOT}`]="edgeProps">
        <Edge
          :source-x="edgeProps.sourceX"
          :source-y="edgeProps.sourceY"
          :targetX="edgeProps.targetX"
          :targetY="edgeProps.targetY"
          :data="edgeProps.data"
          :loop-route="layout.loopRoutes.get(edgeProps.target)"
        />
      </template>
    </VueFlow>
  </div>
</template>

<script setup lang="ts" generic="TConfig = unknown">
import {
  getRectOfNodes,
  getTransformForBounds,
  useNodesInitialized,
  useVueFlow,
  VueFlow,
} from "@vue-flow/core";
import "../../style.css";
import Node from "../Node/index.vue";
import Edge from "../Edge/index.vue";
import { WORKFLOW_NODE_SLOT, WORKFLOW_NODE_TYPE } from "../../utils/constant";
import { layoutWorkflow } from "../../utils/auto-layout-node-position";
import {
  insertNode,
  insertConditionBranch,
  isAddNodeTypeEnabled,
  isInsideLoop,
  type AddNodeOption,
} from "../../utils/add-node";
import { canDeleteNode, removeNode } from "../../utils/delete-node";
import { computed, shallowRef, watch } from "vue";
import type {
  VueFlowNodeProps,
  WorkflowAddableNodeType,
  WorkflowInitialViewport,
  WorkflowNodeClickEvent,
} from "../../types.ts";
import { autoCalEdge } from "../../utils/auto-cal-edge.ts";

const {
  id,
  readonly = false,
  addableNodeTypes,
  initialViewport,
  initialZoom,
} = defineProps<{
  id: string;
  readonly?: boolean;
  /** 「＋」菜单允许添加的节点类型，省略时提供默认选项。 */
  addableNodeTypes?: readonly WorkflowAddableNodeType[];
  /** 打开时及配置变化时应用的位置和缩放比例。 */
  initialViewport?: WorkflowInitialViewport | undefined;
  /** 未给定视口缩放时使用的倍率，省略时适配画布。 */
  initialZoom?: number | undefined;
}>();

const nodesData = defineModel<VueFlowNodeProps<TConfig>[]>("nodes", {
  required: true,
});

const emit = defineEmits<{
  nodeClick: [payload: WorkflowNodeClickEvent];
}>();

const visibleNodes = computed(() =>
  readonly
    ? nodesData.value.filter((node) => node.data?.type !== WORKFLOW_NODE_TYPE.ADD)
    : nodesData.value,
);
const layout = computed(() => layoutWorkflow(visibleNodes.value));
const renderNodes = computed(() => layout.value.nodes);
const renderEdges = computed(() => autoCalEdge(visibleNodes.value));

const { dimensions, fitView, getNodes, minZoom, maxZoom, setViewport, viewportHelper } =
  useVueFlow(id);
const nodesInitialized = useNodesInitialized();
const appliedViewport = shallowRef<WorkflowInitialViewport>();
const requestedViewport = computed<WorkflowInitialViewport>(() => ({
  x: initialViewport?.x,
  y: initialViewport?.y,
  zoom: validZoom(initialViewport?.zoom) ?? validZoom(initialZoom),
}));
const alignmentRatios: Readonly<Partial<Record<string, number>>> = {
  left: 0,
  top: 0,
  center: 0.5,
  right: 1,
  bottom: 1,
};

watch(
  [requestedViewport, nodesInitialized, () => viewportHelper.value.viewportInitialized],
  ([viewport, nodesReady, viewportReady]) => {
    if (!nodesReady || !viewportReady) return;

    const { x, y, zoom } = viewport;
    const previous = appliedViewport.value;
    // 节点编辑时可能重复测量，视口配置未变化时保留当前视图。
    if (
      previous &&
      Object.is(previous.x, x) &&
      Object.is(previous.y, y) &&
      previous.zoom === zoom
    ) {
      return;
    }

    const fixedZoom =
      zoom === undefined ? undefined : Math.min(Math.max(zoom, minZoom.value), maxZoom.value);
    if (x === undefined && y === undefined) {
      if (fixedZoom === undefined) void fitView();
      else void fitView({ minZoom: fixedZoom, maxZoom: fixedZoom });
    } else {
      const nodes = getNodes.value.filter(
        (node) => !node.hidden && node.dimensions.width && node.dimensions.height,
      );
      if (nodes.length === 0) return;

      const bounds = getRectOfNodes(nodes);
      const { width, height } = dimensions.value;
      const fitted = getTransformForBounds(
        bounds,
        width,
        height,
        fixedZoom ?? minZoom.value,
        fixedZoom ?? maxZoom.value,
      );
      void setViewport({
        x:
          resolveViewportOffset(x, width - bounds.width * fitted.zoom, bounds.x * fitted.zoom) ??
          fitted.x,
        y:
          resolveViewportOffset(y, height - bounds.height * fitted.zoom, bounds.y * fitted.zoom) ??
          fitted.y,
        zoom: fitted.zoom,
      });
    }
    appliedViewport.value = viewport;
  },
  { flush: "post", immediate: true },
);

function validZoom(zoom: number | undefined) {
  return typeof zoom === "number" && Number.isFinite(zoom) && zoom > 0 ? zoom : undefined;
}

function resolveViewportOffset(
  value: WorkflowInitialViewport["x"] | WorkflowInitialViewport["y"],
  remainingSpace: number,
  scaledStart: number,
) {
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  if (typeof value !== "string") return undefined;

  const percentage = value.endsWith("%") ? value.slice(0, -1).trim() : undefined;
  const ratio = percentage ? Number(percentage) / 100 : alignmentRatios[value];
  return ratio !== undefined && Number.isFinite(ratio)
    ? remainingSpace * ratio - scaledStart
    : undefined;
}

function handleAddNode(nodeId: string, option: AddNodeOption) {
  if (readonly || !isAddNodeTypeEnabled(option.type, addableNodeTypes)) return;
  nodesData.value = insertNode(nodesData.value, nodeId, option);
}

function handleAddBranch(nodeId: string) {
  if (readonly) return;
  nodesData.value = insertConditionBranch(nodesData.value, nodeId);
}

function handleDelete(nodeId: string) {
  if (readonly || !canDeleteNode(nodesData.value, nodeId)) return;
  nodesData.value = removeNode(nodesData.value, nodeId);
}

function handleNodeClick(nodeId: string) {
  if (readonly) return;
  const node = nodesData.value.find((entry) => entry.id === nodeId);
  if (!node?.data) return;
  const type = node.data.type;
  if (
    type === WORKFLOW_NODE_TYPE.ADD ||
    type === WORKFLOW_NODE_TYPE.START ||
    type === WORKFLOW_NODE_TYPE.END
  )
    return;
  emit("nodeClick", { id: node.id, type });
}
</script>

<style scoped>
.index-container {
  height: 100%;
}
</style>
