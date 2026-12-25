import { z } from "zod";
import {
  chargeDtoSchema,
  createChargeInputSchema,
  deleteChargeInputSchema,
  listChargesInputSchema,
  setLessonDiscountInputSchema,
  updateChargeInputSchema,
} from "#src/billing/charge.schema";
import { oc } from "#src/shared/base.contract";

const tags = ["Billing"];

export const billingContract = {
  charge: {
    list: oc
      .route({ method: "GET", path: "/students/{studentId}/charges", summary: "List a student's charges", tags })
      .input(listChargesInputSchema)
      .output(z.array(chargeDtoSchema)),
    create: oc
      .route({
        method: "POST",
        path: "/students/{studentId}/charges",
        successStatus: 201,
        summary: "Charge a student for something besides a lesson",
        tags,
      })
      .input(createChargeInputSchema)
      .output(chargeDtoSchema),
    update: oc
      .route({ method: "PATCH", path: "/charges/{id}", summary: "Correct a manual charge", tags })
      .input(updateChargeInputSchema)
      .output(chargeDtoSchema),
    setLessonDiscount: oc
      .route({ method: "PUT", path: "/charges/{id}/discount", summary: "Set the discount of a lesson charge", tags })
      .input(setLessonDiscountInputSchema)
      .output(z.void()),
    delete: oc
      .route({ method: "DELETE", path: "/charges/{id}", summary: "Delete a manual charge", tags })
      .input(deleteChargeInputSchema)
      .output(z.void()),
  },
};
