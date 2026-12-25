import { Field, FieldLabel } from "@workspace/design-system/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/design-system/components/ui/select";
import { type PropsWithChildren, useId } from "react";

type DeviceSelectProps = PropsWithChildren<{
  label: string;
  placeholder: string;
  devices: MediaDeviceInfo[];
  value: string | undefined;
  onChoose: (deviceId: string) => void;
}>;

export function DeviceSelect({ label, placeholder, devices, value, onChoose, children }: DeviceSelectProps) {
  const id = useId();
  // Before access is granted browsers list devices without names and ids.
  const options = devices
    .filter((device) => device.deviceId && device.label)
    .map((device) => ({ value: device.deviceId, label: device.label }));
  const selected = options.find((option) => option.value === value)?.value ?? null;

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        items={options}
        value={selected}
        onValueChange={(deviceId) => deviceId && onChoose(deviceId)}
        disabled={options.length === 0}
      >
        <SelectTrigger id={id} className="w-full min-w-0">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {children}
    </Field>
  );
}
