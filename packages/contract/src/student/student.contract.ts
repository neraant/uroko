import { z } from "zod";
import { oc } from "#src/shared/base.contract";
import { studentOptionDtoSchema } from "#src/student/student-option.schema";

export const studentContract = {
  options: oc
    .route({ method: "GET", path: "/students/options", summary: "List the students to choose from", tags: ["Student"] })
    .output(z.array(studentOptionDtoSchema)),
};
