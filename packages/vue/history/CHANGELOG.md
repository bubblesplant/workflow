# @bubblesjs/workflow-vue-history

## 0.2.6

### Patch Changes

- 971fedf: 为审批时间线的详情添加 CSS Grid 展开和收起动画，支持单条切换与全部切换。箭头同步转动，收起后保留插槽状态，并遵循系统的减少动态效果设置。

## 0.2.5

### Patch Changes

- ac8a103: 更新审批记录的纵向时间线样式。将操作人和角色合并到节点标题下方，短字段按可用宽度排列，并突出处理中的审批意见。

## 0.2.4

### Patch Changes

- 7c5c60b: 修正流程流转记录的待处理状态颜色，统一时间线图标和状态标签的实底样式。

## 0.2.3

### Patch Changes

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

- 4817076: 为 WorkflowHistory 增加数据驱动的可折叠流程时间线，支持五种状态、操作人、时间、意见、附件与扩展字段，并提供受控展开、加载和空状态及自定义插槽。

  公开 WorkflowAvatar、WorkflowTimelineDot、WorkflowTimelineTag、WorkflowTimelineItem 和 WorkflowTimeline 五个可独立组合的小组件。WorkflowTimelineItem 的正文由使用方通过默认插槽传入，WorkflowHistory 基于这些组件组合并协调记录展开状态。

### Patch Changes

- 80afeb5: git hooks
