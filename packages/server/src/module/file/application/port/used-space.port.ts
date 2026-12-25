export type FileSpaceRepositoryType = {
  sumReadyFiles: (ownerId: string) => Promise<number>;
};

export type RecordingSpacePortType = {
  getUsedBytes: (tutorId: string) => Promise<number>;
};
