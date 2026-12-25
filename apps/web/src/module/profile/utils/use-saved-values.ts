import { useEffect, useRef } from "react";
import type { FieldValues, Path, PathValue, UseFormReturn } from "react-hook-form";

/** Shows values that changed on the server and leaves the fields that the user has edited as they are. */
export function useSavedValues<TValues extends FieldValues>(
  { getValues, setValue }: Pick<UseFormReturn<TValues>, "getValues" | "setValue">,
  saved: TValues,
): void {
  const previous = useRef(saved);

  useEffect(() => {
    for (const name of Object.keys(saved) as Path<TValues>[]) {
      if (saved[name] !== previous.current[name] && getValues(name) === previous.current[name]) {
        setValue(name, saved[name] as PathValue<TValues, Path<TValues>>);
      }
    }
    previous.current = saved;
  }, [saved, getValues, setValue]);
}
