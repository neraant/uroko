import { useId } from "react";

export function useFieldIds(description?: string) {
  const id = useId();
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;

  function getAriaProps(invalid: boolean) {
    const describedBy = [description && descriptionId, invalid && errorId].filter(Boolean).join(" ");
    return { "aria-invalid": invalid, "aria-describedby": describedBy || undefined };
  }

  return { id, labelId: `${id}-label`, descriptionId, errorId, getAriaProps };
}
