"use client";

import { useSuspenseQuery } from "@tanstack/react-query";
import { UserRole } from "@workspace/contract/auth/auth.schema";
import { HomeworkView } from "@workspace/contract/homework/homework.schema";
import { use } from "react";
import { browser } from "react-dom";
import { HomeworkList } from "@/module/homework/components/homework-list";
import { MyHomeworkList } from "@/module/homework/components/my-homework-list";
import { orpc } from "@/shared/orpc/orpc.client";

export function HomeworkOverview() {
  use(browser());
  const { data } = useSuspenseQuery(orpc.auth.me.queryOptions());

  return data.workspace.role === UserRole.Student ? <MyHomeworkList /> : <HomeworkList view={HomeworkView.Assigned} />;
}
