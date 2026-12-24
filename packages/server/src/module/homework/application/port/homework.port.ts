import type { HomeworkListItemType, HomeworkViewType } from "@workspace/contract/homework/homework.schema";
import type { HomeworkType } from "#src/module/homework/domain/homework.entity";
import type { KeysetType } from "#src/shared/pagination/keyset.cursor";

export type ListHomeworkQueryType = {
  tutorId: string;
  view: HomeworkViewType;
  after?: KeysetType;
  limit: number;
};

export type HomeworkRepositoryType = {
  insert(homework: HomeworkType): Promise<void>;
  findOfTutor(id: string, tutorId: string): Promise<HomeworkType | null>;
  findOfTutorForUpdate(id: string, tutorId: string): Promise<HomeworkType | null>;
  update(homework: HomeworkType): Promise<void>;
  delete(id: string): Promise<void>;
  hasSubmissions(id: string): Promise<boolean>;
  list(query: ListHomeworkQueryType): Promise<HomeworkListItemType[]>;
};

export type HomeworkTransactionType = <T>(
  work: (repos: { homework: HomeworkRepositoryType }) => Promise<T>,
) => Promise<T>;
