# @bubblesjs/workflow-vue-core

## 0.5.1

### Patch Changes

- 78f3714: 修复只读流程图中节点正文无法悬停查看完整内容的问题。提示仅在悬停正文文字时显示，标题和留白不触发。

## 0.5.0

### Minor Changes

- 4055f54: Vue 流程设计器新增 `initialViewport` 属性和 `WorkflowInitialViewport` 类型。可分别用像素、百分比或对齐关键字设置两个轴，并通过 `zoom` 指定缩放比例。省略 `zoom` 时使用 `initialZoom` 或自动适配。

## 0.4.0

### Minor Changes

- 7c5c60b: 流程设计器新增响应式 `initialZoom` 属性。传入 `0.8` 时以 80% 居中打开，更新属性时切换到新比例，省略属性时自动适配画布。

## 0.3.0

### Minor Changes

- 8e61e7a: Vue 流程设计器新增自定义节点，在添加菜单的「其他」组中配有拼图图标。节点使用深青蓝标题栏，应用可编辑名称、说明和业务数据。
- 8e61e7a: Vue 流程设计器新增 `addableNodeTypes` 属性和 `WorkflowAddableNodeType` 类型，可按节点类型筛选添加菜单。`LOOP` 同时启用循环与循环内部的退出选项。

### Patch Changes

- f486fe8: 减少依赖
- 49a3465: 将 React 流程组件的 Ant Design 依赖升级至 6.7.2，并将 Vue 流程核心的 VueUse 依赖升级至 15.1.0。
- 49a3465: 升级工具链，统一 Vite+ 为 1.7.0、配套 Vite 核心为 @voidzero-dev/vite-plus-core@8.3.8000，并同步 oxlint 1.94.0、oxfmt 0.79.0 与 pnpm 锁文件。

  React 工作流组件的 Ant Design 依赖升级到 6.7.1，Vue 相关工具和示例升级到兼容版本。

## 0.2.2

### Patch Changes

- 2802557: 文档发布

## 0.2.1

### Patch Changes

- d135760: 发布流程更新

## 0.2.0

### Minor Changes

- 4817076: 为 Designer 新增 readonly 属性，支持隐藏编辑入口并禁用节点点击的只读展示，保留画布平移与缩放。
- 26ee390: docs 文档

### Patch Changes

- bfcc45a: 升级依赖
- 80afeb5: git hooks
- 4817076: 支持通过 data.description 自定义普通条件与兜底条件的正文，未传时保留原有默认文案。
- 0c71367: 文档docs 更新
