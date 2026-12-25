import { z } from "zod";
import { oc } from "#src/shared/base.contract";
import { studentOptionDtoSchema } from "#src/student/student-option.schema";
import {
  createStudentInputSchema,
  listStudentsInputSchema,
  studentDtoSchema,
  studentPageSchema,
  updateStudentInputSchema,
} from "#src/student/student.schema";

const tags = ["Student"];

export const studentContract = {
  create: oc
    .route({ method: "POST", path: "/students", successStatus: 201, summary: "Add a student", tags })
    .input(createStudentInputSchema)
    .output(studentDtoSchema),
  list: oc
    .route({ method: "GET", path: "/students", summary: "List your students, newest first", tags })
    .input(listStudentsInputSchema)
    .output(studentPageSchema),
  listSubjects: oc
    .route({ method: "GET", path: "/students/subjects", summary: "List the subjects of your students", tags })
    .output(z.array(z.string())),
  options: oc
    .route({ method: "GET", path: "/students/options", summary: "List the students to choose from", tags })
    .output(z.array(studentOptionDtoSchema)),
  get: oc
    .route({ method: "GET", path: "/students/{id}", summary: "Read a student's card", tags })
    .input(z.object({ id: z.uuid() }))
    .output(studentDtoSchema),
  update: oc
    .route({ method: "PATCH", path: "/students/{id}", summary: "Change the given fields of a card", tags })
    .input(updateStudentInputSchema)
    .output(studentDtoSchema),
};
