export type TranslationType<TMessages> = {
  readonly [Key in keyof TMessages]: TMessages[Key] extends string ? string : TranslationType<TMessages[Key]>;
};
