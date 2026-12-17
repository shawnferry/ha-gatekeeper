import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { HaEntity, HaLabel } from "../api";
import { EntityFilterPanel } from "./EntityFilterPanel";
import { Button } from "./ui/button";

type EntityPickerProps = {
  entities: HaEntity[];
  labels: HaLabel[];
  labelsAvailable?: boolean;
  values: string[];
  onChange: (values: string[]) => void;
  domain?: string | null;
  allowDomainFilter?: boolean;
  confirmDescription?: string;
  disabled?: boolean;
};

export function EntityPicker({
  entities,
  labels,
  labelsAvailable,
  values,
  onChange,
  domain = null,
  allowDomainFilter,
  confirmDescription,
  disabled
}: EntityPickerProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const nameByEntityId = useMemo(
    () => new Map(entities.map((entity) => [entity.entityId, entity.name])),
    [entities]
  );

  const triggerText =
    values.length === 0
      ? "Select entities"
      : values.length === 1
        ? nameByEntityId.get(values[0]) ?? values[0]
        : `${values.length} selected`;

  const shouldRestoreTriggerFocus = useRef(false);

  useLayoutEffect(() => {
    if (!open) {
      if (shouldRestoreTriggerFocus.current) {
        shouldRestoreTriggerFocus.current = false;
        triggerRef.current?.focus({ preventScroll: true });
      }
      return;
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        shouldRestoreTriggerFocus.current = true;
        setOpen(false);
      }
    }

    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open]);

  return (
    <div className="space-y-2">
      <Button
        ref={triggerRef}
        type="button"
        variant="secondary"
        aria-label={triggerText}
        aria-expanded={open}
        className="w-full justify-between"
        onClick={() => setOpen((value) => !value)}
        disabled={disabled}
      >
        <span className="truncate">{triggerText}</span>
        <span className="text-xs text-[var(--muted)]">{open ? "Close" : "Edit"}</span>
      </Button>

      {open ? (
        <div className="rounded-md border border-[var(--border)] bg-[var(--surface-muted)] p-3">
          <EntityFilterPanel
            entities={entities}
            labels={labels}
            labelsAvailable={labelsAvailable}
            values={values}
            onChange={onChange}
            domain={domain}
            allowDomainFilter={allowDomainFilter}
            confirmDescription={confirmDescription}
            disabled={disabled}
          />
        </div>
      ) : null}
    </div>
  );
}
