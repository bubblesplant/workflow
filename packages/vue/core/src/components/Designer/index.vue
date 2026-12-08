<template>
  <div class="index-container">
    <VueFlow
      :nodes="renderNodes"
      :edges="renderEdges"
      :id="id"
      :fit-view-on-init="false"
      :style="{ opacity: hasAppliedViewport || renderNodes.length === 0 ? undefined : 0 }"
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
import { useNodesInitialized, useVueFlow, VueFlow } from "@vue-flow/core";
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
import { computed, ref, watch } from "vue";
import type {
  VueFlowNodeProps,
  WorkflowAddableNodeType,
  WorkflowNodeClickEvent,
} from "../../types.ts";
import { autoCalEdge } from "../../utils/auto-cal-edge.ts";

const {
  id,
  readonly = false,
  addableNodeTypes,
  initialZoom,
} = defineProps<{
  id: string;
  readonly?: boolean;
  /** 「＋」菜单允许添加的节点类型，省略时提供默认选项。 */
  addableNodeTypes?: readonly WorkflowAddableNodeType[];
  /** 打开时及属性变化时居中应用的缩放比例，省略时适配画布。 */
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

const { fitView, minZoom, maxZoom, viewportHelper } = useVueFlow(id);
const nodesInitialized = useNodesInitialized();
const hasAppliedViewport = ref(false);
const requestedZoom = computed(() =>
  typeof initialZoom === "number" && Number.isFinite(initialZoom) && initialZoom > 0
    ? initialZoom
    : undefined,
);
let appliedZoom: number | undefined;

watch(
  [requestedZoom, nodesInitialized, () => viewportHelper.value.viewportInitialized],
  ([zoom, nodesReady, viewportReady]) => {
    // 节点测量会在编辑时重复触发，只有缩放配置改变才重新设置视口。
    if (!nodesReady || !viewportReady || (hasAppliedViewport.value && appliedZoom === zoom)) return;

    if (zoom === undefined) {
      void fitView();
    } else {
      const fixedZoom = Math.min(Math.max(zoom, minZoom.value), maxZoom.value);
      void fitView({ minZoom: fixedZoom, maxZoom: fixedZoom });
    }
    appliedZoom = zoom;
    hasAppliedViewport.value = true;
  },
  { flush: "post", immediate: true },
);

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
