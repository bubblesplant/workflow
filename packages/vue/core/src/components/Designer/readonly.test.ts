import { createRenderer, defineComponent, h, nextTick, ref, shallowReactive } from "vue";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import type {
  NodeData,
  VueFlowEdge,
  VueFlowNode,
  VueFlowNodeProps,
  WorkflowAddableNodeType,
  WorkflowInitialViewport,
} from "../../types";
import { insertNode } from "../../utils/add-node";
import { WORKFLOW_NODE_DIMENSIONS, getNodeDimensions } from "../../utils/node-dimensions";
import { createDefaultNodes } from "../../utils/defaultNode";
import { WORKFLOW_EDGE_TYPE, WORKFLOW_NODE_TYPE } from "../../utils/constant";
import Designer from "./index.vue";

type NodeEmit = (event: string, ...args: unknown[]) => void;
interface FlowState {
  nodes: VueFlowNode[];
  edges: VueFlowEdge[];
  elementsSelectable: boolean;
  nodesFocusable: boolean;
  edgesFocusable: boolean;
  panOnDrag?: boolean;
  zoomOnScroll?: boolean;
}

const { renderFlow, nodeEvents, fitView, setViewport } = vi.hoisted(() => ({
  renderFlow: vi.fn(),
  nodeEvents: new Map<NodeData, NodeEmit>(),
  fitView: vi.fn().mockResolvedValue(true),
  setViewport: vi.fn().mockResolvedValue(true),
}));
const viewportReady = ref(true);
const nodesMeasured = ref(true);
const measuredNodes = [
  { computedPosition: { x: 100, y: 160, z: 0 }, dimensions: { width: 400, height: 100 } },
  { computedPosition: { x: 150, y: 1160, z: 0 }, dimensions: { width: 220, height: 200 } },
];

vi.mock("@vue-flow/core", async (importOriginal) => {
  const { computed, defineComponent, h, ref } = await import("vue");
  const { getRectOfNodes, getTransformForBounds } =
    await importOriginal<typeof import("@vue-flow/core")>();
  return {
    getRectOfNodes,
    getTransformForBounds,
    useNodesInitialized: () => nodesMeasured,
    useVueFlow: () => ({
      fitView,
      setViewport,
      dimensions: ref({ width: 1000, height: 800 }),
      getNodes: computed(() => measuredNodes),
      minZoom: ref(0.5),
      maxZoom: ref(2),
      viewportHelper: computed(() => ({ viewportInitialized: viewportReady.value })),
    }),
    VueFlow: defineComponent({
      props: [
        "nodes",
        "edges",
        "elementsSelectable",
        "nodesFocusable",
        "edgesFocusable",
        "panOnDrag",
        "zoomOnScroll",
      ],
      setup(props, { slots }) {
        return () => {
          renderFlow({ ...props });
          return h(
            "div",
            props.nodes.flatMap((node: VueFlowNode) => slots["node-workflow"]?.(node)),
          );
        };
      },
    }),
  };
});

vi.mock("../Node/index.vue", async () => {
  const { defineComponent, h } = await import("vue");
  return {
    default: defineComponent({
      props: ["data", "readonly", "deletable", "addableNodeTypes", "allowExitLoop"],
      emits: ["addNode", "addBranch", "delete", "click"],
      setup(props, { emit }) {
        return () => {
          nodeEvents.set(props.data, emit as NodeEmit);
          return h("span");
        };
      },
    }),
  };
});

vi.mock("../Edge/index.vue", () => ({ default: { render: () => null } }));

// 只需要挂载组件与响应式更新；画布和节点由上面的桩组件记录输入及事件。
const renderer = createRenderer<object, object>({
  createElement: () => ({}),
  createText: () => ({}),
  createComment: () => ({}),
  insert() {},
  remove() {},
  setText() {},
  setElementText() {},
  parentNode: () => null,
  nextSibling: () => null,
  patchProp() {},
});
const mountedRoots: object[] = [];

afterEach(() => {
  for (const root of mountedRoots.splice(0)) renderer.render(null, root);
  nodeEvents.clear();
  viewportReady.value = true;
  nodesMeasured.value = true;
  vi.clearAllMocks();
});

function mountDesigner(
  nodes: VueFlowNodeProps[],
  readonly?: boolean,
  initialZoom?: number,
  initialViewport?: WorkflowInitialViewport,
) {
  const props = shallowReactive<{
    nodes: VueFlowNodeProps[];
    readonly?: boolean;
    addableNodeTypes?: readonly WorkflowAddableNodeType[];
    initialZoom?: number;
    initialViewport?: WorkflowInitialViewport;
  }>({ nodes, initialZoom, initialViewport, ...(readonly === undefined ? {} : { readonly }) });
  const onUpdate = vi.fn((value: VueFlowNodeProps[]) => {
    props.nodes = value;
  });
  const onNodeClick = vi.fn();
  const root = {};
  mountedRoots.push(root);
  renderer.render(
    h(
      defineComponent({
        setup: () => () =>
          h(Designer, {
            id: "readonly-test",
            nodes: props.nodes,
            readonly: props.readonly,
            addableNodeTypes: props.addableNodeTypes,
            initialZoom: props.initialZoom,
            initialViewport: props.initialViewport,
            "onUpdate:nodes": onUpdate,
            onNodeClick,
          }),
      }),
    ),
    root,
  );
  return { props, onUpdate, onNodeClick };
}

const flow = () => renderFlow.mock.lastCall![0] as FlowState;
const findNode = (nodes: VueFlowNodeProps[], type: string) =>
  nodes.find((node) => node.data?.type === type)!;
const emitFrom = (node: VueFlowNodeProps) => nodeEvents.get(node.data!)!;

function nestedNodes() {
  let nodes = insertNode(createDefaultNodes(), "2", {
    type: WORKFLOW_NODE_TYPE.LOOP,
    label: "循环",
  });
  const loop = findNode(nodes, WORKFLOW_NODE_TYPE.LOOP);
  const loopAdd = nodes.find((node) => node.parentNode === loop.id)!;
  nodes = insertNode(nodes, loopAdd.id, {
    type: WORKFLOW_NODE_TYPE.CONDITION_BRANCH,
    label: "分支",
  });
  const condition = findNode(nodes, WORKFLOW_NODE_TYPE.CONDITION);
  const conditionAdd = nodes.find((node) => node.parentNode === condition.id)!;
  nodes = insertNode(nodes, conditionAdd.id, { type: WORKFLOW_NODE_TYPE.APPROVAL, label: "审批" });
  return nodes;
}

describe("Designer 只读模式", () => {
  it("移除添加入口后重新布局和连线，保留条件、循环与空分支路径", () => {
    const nodes = nestedNodes();
    const before = JSON.stringify(nodes);
    const { onUpdate } = mountDesigner(nodes, true);
    const state = flow();
    const visibleIds = new Set(state.nodes.map((node) => node.id));
    const start = findNode(state.nodes, WORKFLOW_NODE_TYPE.START) as VueFlowNode;
    const loop = findNode(state.nodes, WORKFLOW_NODE_TYPE.LOOP) as VueFlowNode;
    const branch = findNode(state.nodes, WORKFLOW_NODE_TYPE.CONDITION_BRANCH);
    const conditions = state.nodes.filter(
      (node) => node.data?.type === WORKFLOW_NODE_TYPE.CONDITION,
    );
    const approval = findNode(state.nodes, WORKFLOW_NODE_TYPE.APPROVAL) as VueFlowNode;
    const end = findNode(state.nodes, WORKFLOW_NODE_TYPE.END);

    expect(state.nodes.some((node) => node.data?.type === WORKFLOW_NODE_TYPE.ADD)).toBe(false);
    expect(conditions).toHaveLength(2);
    expect(loop.position.y - start.position.y).toBe(
      getNodeDimensions(WORKFLOW_NODE_TYPE.START).height + WORKFLOW_NODE_DIMENSIONS.gap,
    );
    expect(approval.position.y).toBe(
      getNodeDimensions(WORKFLOW_NODE_TYPE.CONDITION).height + WORKFLOW_NODE_DIMENSIONS.gap,
    );
    expect(
      state.edges.every((edge) => visibleIds.has(edge.source) && visibleIds.has(edge.target)),
    ).toBe(true);
    for (const condition of conditions) {
      expect(state.edges).toContainEqual(
        expect.objectContaining({ source: branch.id, target: condition.id }),
      );
    }
    const fallback = conditions.find((node) => node.data?.isDefaultCondition)!;
    expect(state.edges).toContainEqual(
      expect.objectContaining({ source: fallback.id, target: end.id }),
    );
    expect(state.edges).toContainEqual(
      expect.objectContaining({
        source: approval.id,
        target: loop.id,
        data: { type: WORKFLOW_EDGE_TYPE.LOOP },
      }),
    );
    expect(JSON.stringify(nodes)).toBe(before);
    expect(onUpdate).not.toHaveBeenCalled();
    expect(state).toMatchObject({
      elementsSelectable: false,
      nodesFocusable: false,
      edgesFocusable: false,
    });
    expect(state.panOnDrag).not.toBe(false);
    expect(state.zoomOnScroll).not.toBe(false);
  });

  it("切为只读后忽略排队的编辑与节点点击，并响应外部数据刷新", async () => {
    const nodes = nestedNodes();
    const before = JSON.stringify(nodes);
    const { props, onUpdate, onNodeClick } = mountDesigner(nodes);
    const add = emitFrom(findNode(nodes, WORKFLOW_NODE_TYPE.ADD));
    const branch = emitFrom(findNode(nodes, WORKFLOW_NODE_TYPE.CONDITION_BRANCH));
    const approvalNode = findNode(nodes, WORKFLOW_NODE_TYPE.APPROVAL);
    const approval = emitFrom(approvalNode);
    props.readonly = true;
    await nextTick();

    add("addNode", { type: WORKFLOW_NODE_TYPE.FILL, label: "填写" });
    branch("addBranch");
    branch("delete");
    approval("delete");
    approval("click");
    await nextTick();
    expect(onUpdate).not.toHaveBeenCalled();
    expect(onNodeClick).not.toHaveBeenCalled();
    expect(props.nodes).toBe(nodes);
    expect(JSON.stringify(nodes)).toBe(before);

    props.nodes = nodes.map((node) =>
      node.id === approvalNode.id ? { ...node, data: { ...node.data!, label: "外部更新" } } : node,
    );
    await nextTick();
    expect(findNode(flow().nodes, WORKFLOW_NODE_TYPE.APPROVAL).data?.label).toBe("外部更新");
    expect(flow().nodes.some((node) => node.data?.type === WORKFLOW_NODE_TYPE.ADD)).toBe(false);
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("默认可编辑，往返切换不改变模型，恢复后可以点击和增删", async () => {
    const nodes = nestedNodes();
    const { props, onUpdate, onNodeClick } = mountDesigner(nodes);
    expect(flow()).toMatchObject({
      elementsSelectable: true,
      nodesFocusable: true,
      edgesFocusable: true,
    });
    expect(flow().nodes).toHaveLength(nodes.length);
    props.readonly = true;
    await nextTick();
    props.readonly = false;
    await nextTick();
    expect(props.nodes).toBe(nodes);
    expect(onUpdate).not.toHaveBeenCalled();
    expect(flow().nodes).toHaveLength(nodes.length);

    const approval = findNode(props.nodes, WORKFLOW_NODE_TYPE.APPROVAL);
    emitFrom(approval)("click");
    expect(onNodeClick).toHaveBeenCalledWith({
      id: approval.id,
      type: WORKFLOW_NODE_TYPE.APPROVAL,
    });
    emitFrom(findNode(props.nodes, WORKFLOW_NODE_TYPE.CONDITION_BRANCH))("addBranch");
    await nextTick();
    expect(
      props.nodes.filter((node) => node.data?.type === WORKFLOW_NODE_TYPE.CONDITION),
    ).toHaveLength(3);
    emitFrom(approval)("delete");
    await nextTick();
    expect(props.nodes.some((node) => node.id === approval.id)).toBe(false);
    emitFrom(findNode(props.nodes, WORKFLOW_NODE_TYPE.ADD))("addNode", {
      type: WORKFLOW_NODE_TYPE.FILL,
      label: "填写",
    });
    await nextTick();
    expect(findNode(props.nodes, WORKFLOW_NODE_TYPE.FILL).data?.label).toBe("填写");
    expect(onUpdate).toHaveBeenCalledTimes(3);
  });
});

describe("Designer 可添加节点", () => {
  it("按当前类型列表限制添加，保留画布中已有节点", async () => {
    const nodes = insertNode(createDefaultNodes(), "2", {
      type: WORKFLOW_NODE_TYPE.FILL,
      label: "填写",
    });
    const { props, onUpdate } = mountDesigner(nodes);
    props.addableNodeTypes = [WORKFLOW_NODE_TYPE.CUSTOM];
    await nextTick();

    const add = emitFrom(findNode(props.nodes, WORKFLOW_NODE_TYPE.ADD));
    add("addNode", { type: WORKFLOW_NODE_TYPE.APPROVAL, label: "审批" });
    expect(onUpdate).not.toHaveBeenCalled();
    expect(findNode(flow().nodes, WORKFLOW_NODE_TYPE.FILL)).toBeDefined();

    const customOption = { type: WORKFLOW_NODE_TYPE.CUSTOM, label: "自定义节点" };
    add("addNode", customOption);
    await nextTick();
    expect(findNode(props.nodes, WORKFLOW_NODE_TYPE.CUSTOM).data?.label).toBe(customOption.label);
    expect(onUpdate).toHaveBeenCalledTimes(1);

    props.addableNodeTypes = [];
    await nextTick();
    add("addNode", customOption);
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });

  it("通过循环配置同时控制循环内的退出节点", async () => {
    const nodes = insertNode(createDefaultNodes(), "2", {
      type: WORKFLOW_NODE_TYPE.LOOP,
      label: "循环",
    });
    const loop = findNode(nodes, WORKFLOW_NODE_TYPE.LOOP);
    const loopAdd = nodes.find((node) => node.parentNode === loop.id)!;
    const { props, onUpdate } = mountDesigner(nodes);
    const addFromLoop = emitFrom(loopAdd);
    const exitOption = { type: WORKFLOW_NODE_TYPE.EXIT_LOOP, label: "退出循环" };

    props.addableNodeTypes = [WORKFLOW_NODE_TYPE.APPROVAL];
    await nextTick();
    addFromLoop("addNode", exitOption);
    expect(onUpdate).not.toHaveBeenCalled();

    props.addableNodeTypes = [WORKFLOW_NODE_TYPE.LOOP];
    await nextTick();
    addFromLoop("addNode", exitOption);
    expect(findNode(props.nodes, WORKFLOW_NODE_TYPE.EXIT_LOOP)).toMatchObject({
      parentNode: loop.id,
      data: exitOption,
    });
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });
});

describe("Designer 初始缩放", () => {
  it("等待首批节点测量，响应缩放参数变化并保留节点编辑时的视口", async () => {
    viewportReady.value = false;
    nodesMeasured.value = false;
    const { props } = mountDesigner([], undefined, 0.8);
    viewportReady.value = true;
    await nextTick();
    expect(fitView).not.toHaveBeenCalled();

    props.nodes = createDefaultNodes();
    nodesMeasured.value = true;
    await nextTick();
    expect(fitView).toHaveBeenLastCalledWith({ minZoom: 0.8, maxZoom: 0.8 });

    props.initialZoom = 0.6;
    await nextTick();
    expect(fitView).toHaveBeenLastCalledWith({ minZoom: 0.6, maxZoom: 0.6 });

    const add = emitFrom(findNode(props.nodes, WORKFLOW_NODE_TYPE.ADD));
    add("addNode", { type: WORKFLOW_NODE_TYPE.APPROVAL, label: "审批" });
    nodesMeasured.value = false;
    await nextTick();
    nodesMeasured.value = true;
    await nextTick();
    expect(fitView).toHaveBeenCalledTimes(2);

    props.initialZoom = undefined;
    await nextTick();
    expect(fitView).toHaveBeenCalledTimes(3);
    expect(fitView).toHaveBeenLastCalledWith();
  });

  it("无效比例使用自动适配，有效比例限制在画布支持范围内", async () => {
    const { props } = mountDesigner(createDefaultNodes(), undefined, Number.NaN);
    expect(fitView).toHaveBeenLastCalledWith();

    props.initialZoom = 0.2;
    await nextTick();
    expect(fitView).toHaveBeenLastCalledWith({ minZoom: 0.5, maxZoom: 0.5 });

    props.initialZoom = 3;
    await nextTick();
    expect(fitView).toHaveBeenLastCalledWith({ minZoom: 2, maxZoom: 2 });
  });
});

describe("Designer 初始视口", () => {
  it("视口与节点就绪后按指定倍率将长流程顶部对齐", async () => {
    viewportReady.value = false;
    nodesMeasured.value = false;
    mountDesigner(createDefaultNodes(), undefined, 0.6, { x: "center", y: "top", zoom: 0.8 });

    nodesMeasured.value = true;
    await nextTick();
    expect(setViewport).not.toHaveBeenCalled();

    viewportReady.value = true;
    await nextTick();
    expect(setViewport).toHaveBeenCalledExactlyOnceWith({ x: 260, y: -128, zoom: 0.8 });
    expect(fitView).not.toHaveBeenCalled();
  });

  it("支持混合使用数值偏移、百分比和对齐关键字", async () => {
    const { props } = mountDesigner(createDefaultNodes(), undefined, undefined, {
      x: 0,
      y: "25%",
      zoom: 0.8,
    });
    expect(setViewport).toHaveBeenLastCalledWith({ x: 0, y: -168, zoom: 0.8 });

    props.initialViewport = { x: "right", y: "bottom", zoom: 0.8 };
    await nextTick();
    expect(setViewport).toHaveBeenLastCalledWith({ x: 600, y: -288, zoom: 0.8 });

    props.initialViewport = { x: "25%", y: 24, zoom: 0.8 };
    await nextTick();
    expect(setViewport).toHaveBeenLastCalledWith({ x: 90, y: 24, zoom: 0.8 });
  });

  it("按配置变化调整视口，省略新倍率时使用旧倍率或自动适配", async () => {
    const { props } = mountDesigner(createDefaultNodes(), undefined, 0.6, { y: "bottom" });
    expect(setViewport).toHaveBeenCalledExactlyOnceWith({ x: 320, y: -16, zoom: 0.6 });

    props.initialViewport = { y: "bottom" };
    nodesMeasured.value = false;
    await nextTick();
    nodesMeasured.value = true;
    await nextTick();
    expect(setViewport).toHaveBeenCalledTimes(1);

    props.initialZoom = undefined;
    await nextTick();
    expect(setViewport).toHaveBeenLastCalledWith({
      x: expect.closeTo(318),
      y: expect.closeTo(-25.067),
      zoom: expect.closeTo(0.606667, 5),
    });

    props.initialViewport = undefined;
    await nextTick();
    expect(fitView).toHaveBeenCalledExactlyOnceWith();
    expect(setViewport).toHaveBeenCalledTimes(2);
  });
});
