"use client";

import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Column } from "@workspace/design-system/components/layout/column";
import { Button } from "@workspace/design-system/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/design-system/components/ui/dialog";
import { Skeleton } from "@workspace/design-system/components/ui/skeleton";
import { toast } from "@workspace/design-system/components/ui/toast";
import { Typography } from "@workspace/design-system/components/ui/typography";
import { PencilIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { BoardSwitch } from "@/module/board/components/board-switch";
import { SectionErrorBoundary } from "@/shared/error/section-error-boundary";
import { useErrorMessage } from "@/shared/error/use-error-message";
import { orpc } from "@/shared/orpc/orpc.client";

type DrawingDialogProps = {
  boardId: string;
};

export function DrawingDialog({ boardId }: DrawingDialogProps) {
  const t = useTranslations("board.drawing");

  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" size="sm" />}>
        <PencilIcon aria-hidden />
        {t("open")}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <SectionErrorBoundary>
          <Suspense fallback={<DrawingSwitchesSkeleton />}>
            <DrawingSwitches boardId={boardId} />
          </Suspense>
        </SectionErrorBoundary>
      </DialogContent>
    </Dialog>
  );
}

function DrawingSwitches({ boardId }: DrawingDialogProps) {
  const t = useTranslations("board.drawing");
  const toErrorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery(orpc.board.getDrawing.queryOptions({ input: { id: boardId }, staleTime: 0 }));
  const options = {
    onError: (error: Error) => toast.add({ type: "error" as const, title: toErrorMessage(error) }),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: orpc.board.getDrawing.key() }),
        queryClient.invalidateQueries({ queryKey: orpc.board.listInLesson.key() }),
      ]),
  };
  const everyone = useMutation(orpc.board.setDrawing.mutationOptions(options));
  const student = useMutation(orpc.board.setStudentDrawing.mutationOptions(options));
  const isPending = everyone.isPending || student.isPending;

  return (
    <Column gap="lg">
      <BoardSwitch
        label={t("everyone")}
        isOn={everyone.isPending ? everyone.variables.isEnabled : data.isEnabled}
        isPending={isPending}
        onChange={(isEnabled) => everyone.mutate({ id: boardId, isEnabled })}
      />
      {data.students.length === 0 && (
        <Typography variant="text-sm" color="muted">
          {t("empty")}
        </Typography>
      )}
      {data.students.length > 0 && (
        <Column as="ul" aria-label={t("students")} className="border-t border-border pt-4">
          {data.students.map(({ id, name, canDraw }) => (
            <li key={id}>
              <BoardSwitch
                label={name}
                isOn={student.isPending && student.variables.studentId === id ? student.variables.canDraw : canDraw}
                isPending={isPending}
                onChange={(isAllowed) => student.mutate({ id: boardId, studentId: id, canDraw: isAllowed })}
              />
            </li>
          ))}
        </Column>
      )}
    </Column>
  );
}

function DrawingSwitchesSkeleton() {
  return (
    <Column gap="lg" aria-hidden>
      <Skeleton className="h-6 w-full" />
      <Skeleton className="h-6 w-full" />
    </Column>
  );
}
