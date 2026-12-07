/**
 * Parse HTML boolean-ish attributes used by ws-control-* elements.
 *
 * - Absent → `defaultWhenAbsent`
 * - default-true attrs: anything except explicit `"false"` is true
 * - default-false attrs: `"true"` or empty string (`attr` present) is true
 */
export declare function parseBooleanAttribute(value: string | null | undefined, defaultWhenAbsent?: boolean): boolean;
/** Whether two raw attribute values differ after boolean parsing. */
export declare function booleanAttributeChanged(oldValue: string | null, newValue: string | null, defaultWhenAbsent: boolean): boolean;
