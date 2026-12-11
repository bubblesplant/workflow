import { WORKFLOW_NODE_TYPE, type WorkflowNode } from "@bubblesjs/workflow-vue-core";

export const initialPurchaseWorkflow: WorkflowNode[] = [
  { id: "start", data: { type: WORKFLOW_NODE_TYPE.START, label: "发起" } },
  {
    id: "request",
    data: {
      type: WORKFLOW_NODE_TYPE.FILL,
      label: "填写采购申请",
      description: "填写采购清单、用途和预算。",
    },
  },
  {
    id: "department",
    data: {
      type: WORKFLOW_NODE_TYPE.APPROVAL,
      label: "部门负责人审核",
      description: "确认采购需求。",
    },
  },
  { id: "end", data: { type: WORKFLOW_NODE_TYPE.END, label: "结束" } },
];

const purchaseSteps = [
  { type: WORKFLOW_NODE_TYPE.APPROVAL, label: "复核供应商报价" },
  { type: WORKFLOW_NODE_TYPE.FILL, label: "登记采购订单" },
  { type: WORKFLOW_NODE_TYPE.APPROVAL, label: "验收到货物资" },
  { type: WORKFLOW_NODE_TYPE.COPY, label: "抄送采购结果" },
];

export function createPurchaseBatch(batchNumber: number): WorkflowNode[] {
  return purchaseSteps.map(({ type, label }, index) => ({
    id: `batch-${batchNumber}-${index + 1}`,
    data: { type, label, description: `第 ${batchNumber} 批采购` },
  }));
}
