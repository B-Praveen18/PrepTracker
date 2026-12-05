import { IpcValidationError } from './validators';

type Spec =
  | { kind: 'str'; max: number; req: boolean }
  | { kind: 'int'; min: number; max: number; req: boolean; nullable: boolean }
  | { kind: 'enum'; values: readonly string[]; req: boolean }
  | { kind: 'date'; req: boolean; nullable?: boolean }
  | { kind: 'num'; min: number; max: number; req: boolean; nullable: boolean };

export const str = (max: number, req = false): Spec => ({ kind: 'str', max, req });
export const int = (min: number, max: number, req = false, nullable = false): Spec => ({
  kind: 'int',
  min,
  max,
  req,
  nullable,
});
export const oneOf = (values: readonly string[], req = false): Spec => ({ kind: 'enum', values, req });
export const date = (req = false, nullable = false): Spec => ({ kind: 'date', req, nullable });
/** Any finite number (decimals allowed), e.g. a package of 4.5 LPA. */
export const num = (min: number, max: number, req = false, nullable = false): Spec => ({ kind: 'num', min, max, req, nullable });
export const id = (): Spec => int(1, Number.MAX_SAFE_INTEGER, true);

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Validates a payload against a flat schema and returns only the declared, validated keys. */
export function parse<T>(payload: unknown, schema: Record<string, Spec>): T {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    throw new IpcValidationError('Payload must be an object.');
  }
  const src = payload as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [key, spec] of Object.entries(schema)) {
    const v = src[key];
    const allowsNull = (spec.kind === 'int' || spec.kind === 'num' || spec.kind === 'date') && Boolean(spec.nullable);
    if (v === undefined || (v === null && !allowsNull)) {
      if (spec.req) throw new IpcValidationError(`${key} is required.`);
      continue;
    }
    switch (spec.kind) {
      case 'str': {
        if (typeof v !== 'string' || v.length > spec.max) {
          throw new IpcValidationError(`${key} must be a string up to ${spec.max} chars.`);
        }
        const t = v.trim();
        if (spec.req && t.length === 0) throw new IpcValidationError(`${key} cannot be empty.`);
        out[key] = t;
        break;
      }
      case 'int':
        if (v === null) {
          out[key] = null;
          break;
        }
        if (typeof v !== 'number' || !Number.isInteger(v) || v < spec.min || v > spec.max) {
          throw new IpcValidationError(`${key} must be an integer between ${spec.min} and ${spec.max}.`);
        }
        out[key] = v;
        break;
      case 'enum':
        if (typeof v !== 'string' || !spec.values.includes(v)) {
          throw new IpcValidationError(`${key} must be one of: ${spec.values.join(', ')}.`);
        }
        out[key] = v;
        break;
      case 'num':
        if (v === null) {
          out[key] = null;
          break;
        }
        if (typeof v !== 'number' || !Number.isFinite(v) || v < spec.min || v > spec.max) {
          throw new IpcValidationError(`${key} must be a number between ${spec.min} and ${spec.max}.`);
        }
        out[key] = v;
        break;
      case 'date':
        if (v === null) {
          out[key] = null;
          break;
        }
        if (typeof v !== 'string' || !DATE_RE.test(v) || Number.isNaN(Date.parse(v))) {
          throw new IpcValidationError(`${key} must be a YYYY-MM-DD date.`);
        }
        out[key] = v;
        break;
    }
  }
  return out as T;
}

/** Optional-object variant: undefined/null payload parses as an empty object. */
export function parseOptional<T>(payload: unknown, schema: Record<string, Spec>): T {
  return parse<T>(payload ?? {}, schema);
}
