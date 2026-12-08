# @bubblesjs/workflow-react-core

## 0.3.0

### Minor Changes

- 7c5c60b: 流程设计器新增响应式 `initialZoom` 属性。传入 `0.8` 时以 80% 居中打开，更新属性时切换到新比例，省略属性时自动适配画布。
- 7c5c60b: React 流程设计器新增「自定义节点」，应用可编辑节点名称、说明和业务配置。新增 `addableNodeTypes` 属性与 `WorkflowAddableNodeType` 类型，用于筛选添加菜单。`LOOP` 同时启用循环与循环内部的退出选项。

## 0.2.2

### Patch Changes

- 49a3465: 将 React 流程组件的 Ant Design 依赖升级至 6.7.2，并将 Vue 流程核心的 VueUse 依赖升级至 15.1.0。
- 49a3465: 升级工具链，统一 Vite+ 为 1.7.0、配套 Vite 核心为 @voidzero-dev/vite-plus-core@8.3.8000，并同步 oxlint 1.94.0、oxfmt 0.79.0 与 pnpm 锁文件。

  React 工作流组件的 Ant Design 依赖升级到 6.7.1，Vue 相关工具和示例升级到兼容版本。

## 0.2.1

### Patch Changes

- 2802557: 文档发布

## 0.2.0

### Minor Changes

- bff414f: 新增基于 FlowGram 的 React 工作流设计器和流程记录组件，提供与 Vue 版兼容的节点数据模型、只读预览、组合组件和独立 React 预览应用。设计器使用 Ant Design 的删除确认、节点添加浮层与操作图标。
