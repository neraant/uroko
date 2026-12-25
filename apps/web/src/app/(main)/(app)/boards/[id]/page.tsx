"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import { Board } from "@/module/board/components/board";

export default function Page() {
  const { id } = useParams<{ id: string }>();

  return (
    <Suspense fallback={<Board.Skeleton />}>
      <Board key={id} id={id} />
    </Suspense>
  );
}
