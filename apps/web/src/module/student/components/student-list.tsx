"use client";

import { useSuspenseInfiniteQuery, useSuspenseQuery } from "@tanstack/react-query";
import { StudentStatus } from "@workspace/contract/student/student.schema";
import {
  SearchIllustration,
  StudentsIllustration,
} from "@workspace/design-system/components/illustrations/illustrations";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import { Card } from "@workspace/design-system/components/ui/card";
import { EmptyState } from "@workspace/design-system/components/ui/empty-state";
import { FormError } from "@workspace/design-system/components/ui/form-error";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { useTranslations } from "next-intl";
import { use, useDeferredValue, useState } from "react";
import { browser } from "react-dom";
import { CreateStudentDialog } from "@/module/student/components/create-student-dialog";
import { StudentFilters, type StudentFiltersType } from "@/module/student/components/student-filters";
import { StudentItem } from "@/module/student/components/student-item";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

const SKELETON_ROWS = 3;
const NO_FILTERS: StudentFiltersType = {
  search: "",
  subject: undefined,
  groupId: undefined,
  status: StudentStatus.Active,
  balance: undefined,
};

export function StudentList() {
  use(browser());
  const t = useTranslations("student.list");
  const toErrorMessage = useErrorMessage();
  const [filters, setFilters] = useState(NO_FILTERS);
  const shownFilters = useDeferredValue(filters);
  const { data: subjects } = useSuspenseQuery(orpc.student.listSubjects.queryOptions());
  const { data: groups } = useSuspenseQuery(orpc.group.options.queryOptions());
  const list = useSuspenseInfiniteQuery(
    orpc.student.list.infiniteOptions({
      input: (cursor: string | undefined) => ({ ...shownFilters, cursor }),
      initialPageParam: undefined,
      getNextPageParam: ({ nextCursor }) => nextCursor,
    }),
  );
  const students = list.data.pages.flatMap((page) => page.items);
  const isFiltered = Boolean(
    shownFilters.search.trim() || shownFilters.subject || shownFilters.groupId || shownFilters.balance,
  );

  return (
    <Column gap="lg" aria-busy={filters !== shownFilters}>
      <StudentFilters value={filters} subjects={subjects} groups={groups} onChange={setFilters} />
      {students.length === 0 && isFiltered && (
        <EmptyState
          illustration={<SearchIllustration />}
          title={t("notFound.title")}
          description={t("notFound.description")}
          actions={
            <Button variant="outline" onClick={() => setFilters(NO_FILTERS)}>
              {t("notFound.reset")}
            </Button>
          }
        />
      )}
      {students.length === 0 && !isFiltered && shownFilters.status === StudentStatus.Archived && (
        <EmptyState illustration={<StudentsIllustration />} title={t("emptyArchive")} />
      )}
      {students.length === 0 && !isFiltered && shownFilters.status === StudentStatus.Active && (
        <EmptyState
          illustration={<StudentsIllustration />}
          title={t("empty.title")}
          description={t("empty.description")}
          actions={<CreateStudentDialog label={t("empty.action")} />}
        />
      )}
      {students.length > 0 && (
        <Column as="ul" gap="sm">
          {students.map((student) => (
            <StudentItem key={student.id} student={student} />
          ))}
        </Column>
      )}
      {list.isError && (
        <>
          <FormError>{toErrorMessage(list.error)}</FormError>
          <Button
            variant="outline"
            className="self-center"
            disabled={list.isFetching}
            onClick={() => (list.isFetchNextPageError ? list.fetchNextPage() : list.refetch())}
          >
            {t("retry")}
          </Button>
        </>
      )}
      {list.hasNextPage && !list.isError && (
        <Button
          variant="outline"
          className="self-center"
          disabled={list.isFetching}
          onClick={() => list.fetchNextPage()}
        >
          {t("loadMore")}
        </Button>
      )}
    </Column>
  );
}

function StudentListSkeleton() {
  return (
    <Column gap="sm" aria-hidden>
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <Card key={index}>
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-5 w-24" />
        </Card>
      ))}
    </Column>
  );
}

StudentList.Skeleton = StudentListSkeleton;
