"use client";

import type { GroupOptionDtoType } from "@workspace/contract/group/group-option.schema";
import {
  SEARCH_MAX_LENGTH,
  StudentBalance,
  type StudentBalanceType,
  StudentStatus,
  type StudentStatusType,
} from "@workspace/contract/student/student.schema";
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
  groupId: string | undefined;
  status: StudentStatusType;
  balance: StudentBalanceType | undefined;
};

type StudentFiltersProps = {
  value: StudentFiltersType;
  subjects: string[];
  groups: GroupOptionDtoType[];
  onChange: (value: StudentFiltersType) => void;
};

export function StudentFilters({ value, subjects, groups, onChange }: StudentFiltersProps) {
  const t = useTranslations("student.filters");

  return (
    <div role="search" className="grid gap-3 sm:grid-cols-3">
      <Input
        type="search"
        className="sm:col-span-3"
        aria-label={t("search")}
        placeholder={t("search")}
        maxLength={SEARCH_MAX_LENGTH}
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
        label={t("group")}
        value={value.groupId}
        options={[
          { value: undefined, label: t("anyGroup") },
          ...groups.map(({ id, name }) => ({ value: id, label: name })),
        ]}
        onChange={(groupId) => onChange({ ...value, groupId })}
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
      <FilterSelect
        label={t("balance")}
        value={value.balance}
        options={[
          { value: undefined, label: t("anyBalance") },
          { value: StudentBalance.Debt, label: t("debt") },
        ]}
        onChange={(balance) => onChange({ ...value, balance })}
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
  const itemsByIndex = options.map((option, index) => ({
    ...option,
    value: option.value === undefined ? ANY : `${index}`,
  }));
  const selected = options.findIndex((option) => option.value === value);

  return (
    <Select
      items={itemsByIndex}
      value={itemsByIndex[selected]?.value ?? null}
      onValueChange={(key) => {
        const option = options[itemsByIndex.findIndex((item) => item.value === key)];
        if (option) {
          onChange(option.value);
        }
      }}
    >
      <SelectTrigger aria-label={label} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {itemsByIndex.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
