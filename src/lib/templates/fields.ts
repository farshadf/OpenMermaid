import { isRecord } from '../documents/validation';

// Each generator validates its own values after this shared shape check.
export function hasFields(input: unknown, defaults: object): input is Record<string, unknown> {
  const keys = Object.keys(defaults);
  return (
    isRecord(input) &&
    Reflect.ownKeys(input).length === keys.length &&
    keys.every((key) => Object.hasOwn(input, key))
  );
}
