export type FileSpaceRepositoryType = {
  sumAttachedFiles: (ownerId: string) => Promise<number>;
};

export type RecordingSpacePortType = {
  getUsedBytes: (tutorId: string) => Promise<number>;
};
