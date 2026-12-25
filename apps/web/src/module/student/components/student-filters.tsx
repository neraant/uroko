"use client";

import { StudentStatus, type StudentStatusType } from "@workspace/contract/student/student.schema";
import { Input } from "@workspace/design-system/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/design-system/components/ui/select";
import { useTranslations } from "next-intl";

const ANY = "any";

export type StudentFiltersType = {
  search: string;
  subject: string | undefined;
  status: StudentStatusType;
};

type StudentFiltersProps = {
  value: StudentFiltersType;
  subjects: string[];
  onChange: (value: StudentFiltersType) => void;
};

export function StudentFilters({ value, subjects, onChange }: StudentFiltersProps) {
  const t = useTranslations("student.filters");

  return (
    <div role="search" className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
      <Input
        type="search"
        aria-label={t("search")}
        placeholder={t("search")}
        value={value.search}
        onChange={(event) => onChange({ ...value, search: event.target.value })}
      />
      <FilterSelect
        label={t("subject")}
        value={value.subject}
        options={[
          { value: undefined, label: t("anySubject") },
          ...subjects.map((subject) => ({ value: subject, label: subject })),
        ]}
        onChange={(subject) => onChange({ ...value, subject })}
      />
      <FilterSelect
        label={t("status")}
        value={value.status}
        options={[
          { value: StudentStatus.Active, label: t("active") },
          { value: StudentStatus.Archived, label: t("archived") },
        ]}
        onChange={(status) => onChange({ ...value, status })}
      />
    </div>
  );
}

type FilterSelectProps<TValue extends string | undefined> = {
  label: string;
  value: TValue;
  options: { value: TValue; label: string }[];
  onChange: (value: TValue) => void;
};

function FilterSelect<TValue extends string | undefined>({
  label,
  value,
  options,
  onChange,
}: FilterSelectProps<TValue>) {
  // The index is the key: a subject is free text and could match any reserved word.
  const items = options.map((option, index) => ({ ...option, value: option.value === undefined ? ANY : `${index}` }));
  const selected = options.findIndex((option) => option.value === value);

  return (
    <Select
      items={items}
      value={items[selected]?.value ?? null}
      onValueChange={(key) => {
        const option = options[items.findIndex((item) => item.value === key)];
        if (option) {
          onChange(option.value);
        }
      }}
    >
      <SelectTrigger aria-label={label} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
