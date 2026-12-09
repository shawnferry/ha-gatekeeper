import { useEffect, useMemo, useState } from "react";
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

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open]);

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="secondary"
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
