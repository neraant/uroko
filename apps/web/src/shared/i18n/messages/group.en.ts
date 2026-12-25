import { GroupErrorCode, type GroupErrorCodeType } from "@workspace/contract/group/group.error-code";

export const groupEn = {
  list: {
    title: "Groups",
    empty: {
      title: "No groups yet",
      description: "One fish is a student, several are a school. Your groups will gather here.",
    },
    members: "{count, plural, =0 {No students} one {# student} other {# students}}",
    pricePerLesson: "{price} per lesson",
    loadMore: "Load more",
    retry: "Try again",
  },
  card: {
    title: "Group",
    price: "Lesson price per student",
  },
  form: {
    name: "Name",
    subject: "Subject",
    subjectHint: "Optional",
    lessonPrice: "Lesson price per student",
    currency: "Currency",
    students: "Students",
    studentsHint: "You can add or remove students later",
    studentsPlaceholder: "Start typing a name",
    noStudents: "No students to add",
    personalPriceFor: "Price for {name}",
    otherCurrency: "This student pays in another currency, so set a price for them",
    cancel: "Cancel",
  },
  create: {
    open: "New group",
    submit: "Create group",
  },
  edit: {
    open: "Edit",
    title: "Edit group",
    submit: "Save",
  },
  members: {
    title: "Students",
    empty: "Nobody is in this group yet. Add the first student.",
    archived: "In the archive",
    personalPrice: "Personal price",
    noPrice: "Set a price",
    actions: "Actions for {name}",
  },
  addMember: {
    open: "Add student",
    title: "Add a student",
    description: "The student joins the group’s upcoming lessons and its chat.",
    student: "Student",
    submit: "Add student",
    callFull: "This group has upcoming calls in Uroko, and a call fits up to 9 students",
  },
  memberPrice: {
    open: "Change price",
    title: "Price for {name}",
    label: "Personal price",
    hint: "Leave it empty to use the group price: {price}",
    submit: "Save",
  },
  removeMember: {
    open: "Remove from group",
    title: "Remove {name} from the group?",
    description:
      "The student leaves upcoming lessons and loses access to the group’s chat and materials. Past lessons, homework and payments stay.",
    submit: "Remove",
  },
  errors: {
    [GroupErrorCode.NotFound]: "This group no longer exists",
    [GroupErrorCode.MemberNotFound]: "This student is no longer in the group",
    [GroupErrorCode.StudentNotFound]: "This student is in the archive or no longer exists",
    [GroupErrorCode.MemberExists]: "This student is already in the group",
    [GroupErrorCode.PersonalPriceRequired]: "Set a personal price for each student who pays in another currency",
  } satisfies Record<GroupErrorCodeType, string>,
} as const;
