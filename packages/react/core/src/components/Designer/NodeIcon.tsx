import {
  ApartmentOutlined,
  AuditOutlined,
  BranchesOutlined,
  EditOutlined,
  LogoutOutlined,
  SendOutlined,
  SyncOutlined,
} from "@ant-design/icons";
import type { WorkflowNodeType } from "../../types";
import { WORKFLOW_NODE_TYPE } from "../../utils/constant";

const icons = {
  common: AuditOutlined,
  approval: AuditOutlined,
  fill: EditOutlined,
  copy: SendOutlined,
  "condition-branch": BranchesOutlined,
  condition: ApartmentOutlined,
  loop: SyncOutlined,
  "exit-loop": LogoutOutlined,
} as const;

export function NodeIcon({ type }: { type: WorkflowNodeType }) {
  if (type === WORKFLOW_NODE_TYPE.CUSTOM) {
    return (
      <svg
        aria-hidden="true"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 7h3.5v-.6a2.5 2.5 0 0 1 5 0V7H18a2 2 0 0 1 2 2v3h-1a2.5 2.5 0 0 0 0 5h1v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" />
      </svg>
    );
  }
  if (!(type in icons)) return null;
  const Icon = icons[type as keyof typeof icons];
  return <Icon aria-hidden="true" />;
}
