"use client";

import { useParams } from "next/navigation";
import { StudentHomework } from "@/module/homework/components/student-homework";

export default function Page() {
  const { id } = useParams<{ id: string }>();

  return <StudentHomework studentId={id} />;
}
