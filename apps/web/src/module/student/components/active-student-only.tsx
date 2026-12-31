"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { type PropsWithChildren, use } from "react";
import { browser } from "react-dom";
import { orpc } from "@/shared/orpc/orpc.client";

export function ActiveStudentOnly({ id, children }: PropsWithChildren<{ id: string }>) {
  use(browser());
  const { data: student } = useSuspenseQuery(orpc.student.get.queryOptions({ input: { id } }));

  return student.archivedAt ? null : children;
}
