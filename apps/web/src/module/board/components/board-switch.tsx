import { Field, FieldContent, FieldDescription, FieldLabel } from "@workspace/design-system/components/ui/field";
import { Switch } from "@workspace/design-system/components/ui/switch";
import { useId } from "react";

type BoardSwitchProps = {
  label: string;
  hint?: string;
  isOn: boolean;
  isPending: boolean;
  onChange: (isOn: boolean) => void;
};

export function BoardSwitch({ label, hint, isOn, isPending, onChange }: BoardSwitchProps) {
  const id = useId();
  const name = <FieldLabel htmlFor={id}>{label}</FieldLabel>;

  return (
    <Field orientation="horizontal">
      {hint ? (
        <FieldContent>
          {name}
          <FieldDescription>{hint}</FieldDescription>
        </FieldContent>
      ) : (
        name
      )}
      <Switch id={id} checked={isOn} disabled={isPending} onCheckedChange={onChange} />
    </Field>
  );
}
