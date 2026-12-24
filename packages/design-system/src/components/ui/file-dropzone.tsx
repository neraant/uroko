"use client";

import { cn } from "@workspace/design-system/lib/utils";
import { UploadIcon } from "lucide-react";
import { type ComponentProps, type DragEvent, useState } from "react";

type FileDropzoneProps = Omit<ComponentProps<"input">, "type" | "value" | "onChange" | "title"> & {
  title: string;
  hint?: string;
  onFilesSelect: (files: File[]) => void;
};

export function FileDropzone({
  title,
  hint,
  onFilesSelect,
  multiple = false,
  disabled = false,
  className,
  ...inputProps
}: FileDropzoneProps) {
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  function selectFiles(files: FileList | null) {
    const selected = Array.from(files ?? []);
    if (selected.length > 0) onFilesSelect(multiple ? selected : selected.slice(0, 1));
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setIsDraggingOver(false);
    if (!disabled) selectFiles(event.dataTransfer.files);
  }

  return (
    <label
      data-slot="file-dropzone"
      data-dragging={isDraggingOver || undefined}
      onDragOver={(event) => {
        event.preventDefault();
        setIsDraggingOver(!disabled);
      }}
      onDragLeave={() => setIsDraggingOver(false)}
      onDrop={handleDrop}
      className={cn(
        "group/dropzone flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-input bg-card px-6 py-8 text-center transition-colors hover:bg-muted has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring has-disabled:cursor-not-allowed has-disabled:opacity-50 has-aria-invalid:border-destructive data-dragging:border-primary data-dragging:bg-accent data-dragging:text-accent-foreground",
        className,
      )}
    >
      <input
        type="file"
        multiple={multiple}
        disabled={disabled}
        {...inputProps}
        className="sr-only"
        onChange={(event) => {
          selectFiles(event.target.files);
          event.target.value = "";
        }}
      />
      <span className="flex size-12 items-center justify-center rounded-full bg-sun text-ink transition-transform group-data-dragging/dropzone:-translate-y-1">
        <UploadIcon aria-hidden className="size-6" />
      </span>
      <span className="text-sm font-semibold">{title}</span>
      {hint && <span className="text-sm text-muted-foreground group-data-dragging/dropzone:text-inherit">{hint}</span>}
    </label>
  );
}
