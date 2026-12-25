import { z } from "zod";
import {
  chooseGoogleCalendarInputSchema,
  googleConnectionDtoSchema,
  googleSettingsDtoSchema,
} from "#src/google/google.schema";
import { oc } from "#src/shared/base.contract";

export const googleContract = {
  getConnection: oc
    .route({ method: "GET", path: "/google/connection", summary: "Get the Google connection", tags: ["Google"] })
    .output(googleConnectionDtoSchema.nullable()),
  getSettings: oc
    .route({
      method: "GET",
      path: "/google/settings",
      summary: "Get the Google connection and the calendars to choose from",
      tags: ["Google"],
    })
    .output(googleSettingsDtoSchema),
  startConnect: oc
    .route({
      method: "POST",
      path: "/google/connection",
      summary: "Get the address of Google's consent page",
      tags: ["Google"],
    })
    .output(z.object({ url: z.string() })),
  chooseCalendar: oc
    .route({
      method: "PUT",
      path: "/google/calendar",
      summary: "Choose the calendar for lessons",
      tags: ["Google"],
    })
    .input(chooseGoogleCalendarInputSchema),
  disconnect: oc.route({
    method: "DELETE",
    path: "/google/connection",
    summary: "Disconnect Google Calendar",
    tags: ["Google"],
  }),
};
