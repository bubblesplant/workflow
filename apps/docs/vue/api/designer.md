# Vue Designer

`Designer` 是工作流画布组件，通过模型同步节点数据，通过事件通知业务侧打开配置表单。

```ts
import { Designer } from "@bubblesjs/workflow-vue-core";
import "@bubblesjs/workflow-vue-core/style.css";
```

## 基本使用

```vue
<Designer id="expense-flow" v-model:nodes="nodes" @node-click="handleNodeClick" />
```

父容器需要有明确高度。完整代码见[快速开始](../guide/getting-started)。

## Props

| 名称               | 类型                                 | 必填 | 说明                                        |
| ------------------ | ------------------------------------ | ---- | ------------------------------------------- |
| `id`               | `string`                             | 是   | Vue Flow 实例 ID；同一页面内保持唯一        |
| `nodes`            | `WorkflowNode<TConfig>[]`            | 是   | 通过 `v-model:nodes` 绑定流程结构与业务配置 |
| `readonly`         | `boolean`                            | 否   | 是否只读；默认 `false`                      |
| `initialZoom`      | `number`                             | 否   | 打开画布或属性更新时使用的缩放倍数          |
| `initialViewport`  | `WorkflowInitialViewport`            | 否   | 打开画布或属性更新时使用的平移与缩放        |
| `addableNodeTypes` | `readonly WorkflowAddableNodeType[]` | 否   | 添加菜单中允许选择的节点类型                |

`Designer` 支持泛型 `TConfig`，由节点模型中的业务配置类型推断。每个实例应使用独立的节点数组。

## 设定缩放比例

```vue
<Designer id="expense-flow" v-model:nodes="nodes" :initial-zoom="zoom" />
```

将 `zoom` 初始化为 `ref<number | undefined>(0.8)`，画布会以原始尺寸的 80% 居中打开。更新 `zoom.value` 时，画布会切到新比例并居中。省略属性时自动适配，从有效值恢复为 `undefined` 时重新适配一次。超出画布缩放范围的正数会取最近的边界值，非正数和非有限值按省略处理。

## 设定初始视口

```vue
<Designer
  id="expense-flow"
  v-model:nodes="nodes"
  :initial-viewport="{ x: 'center', y: 'top', zoom: 0.8 }"
/>
```

流程以 80% 缩放打开，水平居中，流程顶部与画布上沿对齐。`x` 和 `y` 可分别选择以下写法。

- 数字直接用作 Vue Flow 的平移量，单位为像素。例如 `y: 24` 将流程坐标原点向下移 24 像素。
- 对齐关键字按缩放后的流程边界定位。`x` 支持 `'left'`、`'center'`、`'right'`，`y` 支持 `'top'`、`'center'`、`'bottom'`。
- 百分比也按缩放后的流程边界计算。`'0%'` 对齐左侧或顶部，`'50%'` 居中，`'100%'` 对齐右侧或底部。

省略的轴使用自动适配计算的居中位置。缩放优先取有效的 `initialViewport.zoom`，其次取 `initialZoom`，两者都省略时自动适配。视口配置变化时重新定位，编辑节点时保留当前视口。

## 限制可添加的节点

此示例的添加菜单只提供审批和自定义节点。

```vue
<template>
  <div style="height: 480px">
    <Designer id="expense-flow" v-model:nodes="nodes" :addable-node-types="addableNodeTypes" />
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { createDefaultNodes, Designer, WORKFLOW_NODE_TYPE } from "@bubblesjs/workflow-vue-core";
import "@bubblesjs/workflow-vue-core/style.css";

const nodes = ref(createDefaultNodes());
const addableNodeTypes = [WORKFLOW_NODE_TYPE.APPROVAL, WORKFLOW_NODE_TYPE.CUSTOM];
</script>
```

省略该属性时，菜单显示当前位置支持的全部节点类型。传入数组后，菜单按固定的分组和顺序显示所选类型。传入空数组时，菜单显示「暂无可添加节点」。画布上的已有节点照常显示。

配置 `WORKFLOW_NODE_TYPE.LOOP` 可启用「循环」，也会在循环内部的添加菜单启用「退出循环」。

## Events

| 事件           | 参数                      | 触发时机                                             |
| -------------- | ------------------------- | ---------------------------------------------------- |
| `update:nodes` | `WorkflowNode<TConfig>[]` | 添加节点、删除节点或增加条件分支后，返回新的完整数组 |
| `node-click`   | `WorkflowNodeClickEvent`  | 点击业务节点、条件、分支或循环容器时                 |

### node-click

```ts
interface WorkflowNodeClickEvent {
  id: string;
  type: Exclude<WorkflowNodeType, "add" | "start" | "end">;
}
```

事件不携带节点配置或 Vue Flow 实例。请根据 `id` 从自己的模型读取最新节点。

也可以显式处理模型更新，适合集中式状态管理：

```vue
<Designer id="expense-flow" :nodes="nodes" @update:nodes="nodes = $event" />
```

## 只读模式

```vue
<Designer id="expense-preview" :nodes="nodes" readonly />
```

`readonly` 为 `true` 时，隐藏添加节点、增加分支和删除入口，禁用鼠标与键盘触发的节点点击，不触发 `node-click` 或 `update:nodes`。画布仍支持平移与缩放，使用方更新 `nodes` 后会正常刷新展示。

只读展示会先过滤添加入口，再重新计算布局和连线，不保留添加节点的空位。条件规则、兜底条件和循环结构仍会保留；原始 `nodes` 不会被修改，关闭只读后恢复添加入口。

## 布局行为

- 根据 `initialViewport` 和 `initialZoom` 设定视口，省略时初次挂载自动适配视图。
- 不允许拖拽节点、手动连接节点或修改连线。
- 关闭通过键盘 Delete 删除；使用卡片上的删除按钮。
- 节点位置、分支排列和循环回线由内部算法计算。
- `deletable: false` 禁止单独删除该节点；删除祖先容器仍会移除整个子树。

## 扩展边界

当前没有公开的 slots、实例方法或 Vue Flow 参数透传接口。不要依赖组件内部 DOM、内部工具函数或私有实例实现业务逻辑。

基础卡片可独立使用，见[节点卡片](./cards)。它们不会自动注册为 `Designer` 的自定义节点。
