# React Designer

```tsx
import { Designer } from "@bubblesjs/workflow-react-core";
import "@bubblesjs/workflow-react-core/style.css";
```

父容器需要明确高度。完整接入示例见[快速开始](../guide/getting-started)。

## Props

`DesignerProps<TConfig = unknown>`：

| 属性               | 类型                                       | 默认值  | 说明                                   |
| ------------------ | ------------------------------------------ | ------- | -------------------------------------- |
| `id`               | `string`                                   | 必填    | 设计器实例 ID，同页唯一                |
| `nodes`            | `WorkflowNode<TConfig>[]`                  | 必填    | 受控源节点数组                         |
| `onNodesChange`    | `(nodes: WorkflowNode<TConfig>[]) => void` | —       | 结构编辑后的完整节点数组，父组件需回写 |
| `readonly`         | `boolean`                                  | `false` | 隐藏编辑入口并禁用配置回调             |
| `initialZoom`      | `number`                                   | —       | 打开画布或属性更新时使用的缩放倍数     |
| `addableNodeTypes` | `readonly WorkflowAddableNodeType[]`       | —       | 添加菜单可选的节点类型                 |
| `onNodeClick`      | `(event: WorkflowNodeClickEvent) => void`  | —       | 点击业务节点，打开业务配置             |
| `className`        | `string`                                   | —       | 容器 CSS 类名                          |
| `style`            | `CSSProperties`                            | —       | 容器内联样式                           |

## 设定缩放比例

```tsx
<Designer id="workflow" nodes={nodes} onNodesChange={setNodes} initialZoom={zoom} />
```

将 `zoom` 初始化为 `useState<number | undefined>(0.8)` 的状态值，画布会以原始尺寸的 80% 居中打开。更新 `zoom` 时，画布会切到新比例并居中。省略属性时自动适配，从有效值恢复为 `undefined` 时重新适配一次。超出画布缩放范围的正数会取最近的边界值，非正数和非有限值按省略处理。

## 限制可添加的节点

通过 `addableNodeTypes` 控制「＋」菜单的选项。以下示例只提供审批和自定义节点。

```tsx
import { Designer, WORKFLOW_NODE_TYPE } from "@bubblesjs/workflow-react-core";

<Designer
  id="workflow"
  nodes={nodes}
  onNodesChange={setNodes}
  addableNodeTypes={[WORKFLOW_NODE_TYPE.APPROVAL, WORKFLOW_NODE_TYPE.CUSTOM]}
/>;
```

省略此属性时，菜单显示当前位置支持的全部节点类型。传入空数组时，打开菜单会显示「暂无可添加节点」。画布上的已有节点仍可展示、编辑和删除，已有条件容器也可继续添加分支。

选用 `WORKFLOW_NODE_TYPE.LOOP` 可添加循环。在循环内部的菜单中，此选项也会提供「退出循环」。可配置的类型见 [WorkflowAddableNodeType](./model#workflowaddablenodetype)。

## onNodesChange

添加、删除节点或新增条件时，回调返回新的源节点数组。请通过 React state 回写：

```tsx
<Designer id="workflow" nodes={nodes} onNodesChange={setNodes} />
```

组件不会替使用方保存数据。业务表单修改配置时也需生成新的数组、节点和 `data` 引用，见[节点业务配置](../guide/configuration)。

## onNodeClick

```ts
interface WorkflowNodeClickEvent {
  id: string;
  type: Exclude<WorkflowNodeType, "start" | "add" | "end">;
}
```

回调提供节点 ID 与业务类型，不携带节点快照。通过 ID 从当前 `nodes` 中查找配置。开始、结束、添加入口和只读实例不触发此回调。

## 只读模式

`readonly` 隐藏添加、删除和增加条件等编辑入口，不触发配置回调；外部更新 `nodes` 后仍会重新展示流程。单个节点的 `deletable: false` 仅禁止单独删除，不能代替整体只读。

## 加载与定制范围

服务端渲染容器，客户端挂载后通过 `lazy` 和 `Suspense` 加载 FlowGram 画布，加载文案为“正在加载流程画布…”。组件自动计算布局与连线，并使用内置卡片展示各类节点。

「自定义节点」使用内置卡片与应用提供的业务数据，见[自定义节点](../guide/nodes#自定义节点)。公开的[节点卡片](./cards)可在业务界面独立使用。源模型和工具见[类型与工具](./model)。
