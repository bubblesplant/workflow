import { useEffect, useId, useRef, useState } from "react";
import { PlusOutlined } from "@ant-design/icons";
import { Popover } from "antd";
import { getAddNodeGroups, isInsideLoop } from "../../utils/add-node";
import { useWorkflow } from "./context";
import { NodeIcon } from "./NodeIcon";

export function AddNode({ id }: { id: string }) {
  const workflow = useWorkflow();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const focusOnOpen = useRef(false);
  useEffect(() => {
    if (workflow.readonly) {
      focusOnOpen.current = false;
      setOpen(false);
    }
  }, [workflow.readonly]);
  if (workflow.readonly) return null;
  const groups = getAddNodeGroups(workflow.addableNodeTypes, isInsideLoop(workflow.nodes, id));
  return (
    <div
      className="workflow-react-add"
      onPointerDown={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (open && event.key === "Escape") {
          event.preventDefault();
          focusOnOpen.current = false;
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <Popover
        trigger="click"
        placement="right"
        destroyOnHidden
        open={open}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) focusOnOpen.current = false;
          setOpen(nextOpen);
        }}
        afterOpenChange={(nextOpen) => {
          if (!nextOpen || !focusOnOpen.current) return;
          focusOnOpen.current = false;
          menu.current?.querySelector<HTMLElement>("button, [tabindex='-1']")?.focus();
        }}
        content={
          <div
            ref={menu}
            id={menuId}
            className="workflow-react-add__menu"
            role="group"
            aria-label="选择节点类型"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
            }}
          >
            <p className="workflow-react-add__title">添加流程节点</p>
            {groups.length === 0 && <p tabIndex={-1}>暂无可添加节点</p>}
            {groups.map((group) => (
              <div key={group.label}>
                <p>{group.label}</p>
                <div className="workflow-react-add__options">
                  {group.options.map((option) => (
                    <button
                      key={option.type}
                      type="button"
                      onClick={(event) => {
                        workflow.insert(id, option);
                        setOpen(false);
                        if (event.detail === 0) trigger.current?.focus();
                      }}
                    >
                      <span style={{ background: option.color }} aria-hidden="true">
                        <NodeIcon type={option.type} />
                      </span>
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        }
      >
        <button
          ref={trigger}
          type="button"
          className="workflow-react-add__trigger"
          aria-label="添加节点"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          onClickCapture={(event) => {
            focusOnOpen.current = !open && event.detail === 0;
          }}
        >
          <PlusOutlined aria-hidden="true" />
        </button>
      </Popover>
    </div>
  );
}
