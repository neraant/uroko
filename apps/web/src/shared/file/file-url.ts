export const getFileUrl = (id: string): string => `/api/files/${id}`;

export const getFileDownloadUrl = (id: string): string => `${getFileUrl(id)}?download`;
