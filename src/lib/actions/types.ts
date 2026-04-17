export type FormState<Fields extends string = string> = {
  error?: string;
  fieldErrors?: Partial<Record<Fields, string>>;
};
