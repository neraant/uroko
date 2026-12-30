import { routes } from "@/shared/routes.const";

export const getWorkPath = (homeworkId: string, workId: string) => `${routes.homework}/${homeworkId}?work=${workId}`;
