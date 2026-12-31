import { accountDeletionDtoSchema, confirmDeletionInputSchema } from "#src/profile/account-deletion.schema";
import {
  profileDtoSchema,
  profilePreferencesSchema,
  teachingSettingsDtoSchema,
  teachingSettingsSchema,
  updateProfileInputSchema,
} from "#src/profile/profile.schema";
import { oc } from "#src/shared/base.contract";

export const profileContract = {
  get: oc
    .route({ method: "GET", path: "/profile", summary: "Get the profile", tags: ["Profile"] })
    .output(profileDtoSchema),
  update: oc
    .route({ method: "PATCH", path: "/profile", summary: "Change the given profile fields", tags: ["Profile"] })
    .input(updateProfileInputSchema)
    .output(profileDtoSchema),
  initialize: oc
    .route({
      method: "POST",
      path: "/profile/initialize",
      summary: "Save the language and time zone of the browser at the first sign-in",
      tags: ["Profile"],
    })
    .input(profilePreferencesSchema)
    .output(profileDtoSchema),
  getTeachingSettings: oc
    .route({ method: "GET", path: "/profile/teaching", summary: "Get the defaults for new lessons", tags: ["Profile"] })
    .output(teachingSettingsDtoSchema),
  updateTeachingSettings: oc
    .route({
      method: "PUT",
      path: "/profile/teaching",
      summary: "Change the defaults for new lessons",
      tags: ["Profile"],
    })
    .input(teachingSettingsSchema)
    .output(teachingSettingsSchema),
  getDeletion: oc
    .route({
      method: "GET",
      path: "/profile/deletion",
      summary: "See what account deletion removes",
      tags: ["Profile"],
    })
    .output(accountDeletionDtoSchema),
  requestDeletion: oc.route({
    method: "POST",
    path: "/profile/deletion",
    summary: "Send an email with a link that confirms account deletion",
    tags: ["Profile"],
  }),
  confirmDeletion: oc
    .route({
      method: "POST",
      path: "/profile/deletion/confirm",
      summary: "Delete the account with the token from the email",
      tags: ["Profile"],
    })
    .input(confirmDeletionInputSchema),
};
