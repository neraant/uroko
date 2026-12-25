export type LegalDocumentType = {
  title: string;
  summary: string;
  updatedOn: string;
  sections: { title: string; paragraphs: string[] }[];
};
