/** The DTCG 2025.10 token types this package supports. */
export const TOKEN_TYPES = [
  "color",
  "dimension",
  "fontFamily",
  "fontWeight",
  "number",
  "typography",
] as const;

export type TokenType = (typeof TOKEN_TYPES)[number];

/** A parsed DTCG document, group or token: untyped until validated. */
export type TokenTree = Readonly<Record<string, unknown>>;

export interface ColorValue {
  colorSpace: "srgb";
  components: [number, number, number];
  hex: string;
}

export interface DimensionValue {
  value: number;
  unit: "px" | "rem";
}

/** A typography value with every alias resolved and the family normalized to a stack. */
export interface TypographyValue {
  fontFamily: string[];
  fontSize: DimensionValue;
  fontWeight: number;
  letterSpacing: DimensionValue;
  lineHeight: number;
}

interface FlatTokenBase {
  /** Group names then the token name, e.g. `["color", "on-surface"]`. */
  path: string[];
  /** `$extensions` of the token itself (group extensions are not inherited). */
  extensions: Record<string, unknown>;
  description: string | undefined;
}

/** A token with its `$type` inherited from groups and its `$value` fully alias-resolved. */
export type FlatToken = FlatTokenBase &
  (
    | { type: "color"; value: ColorValue }
    | { type: "dimension"; value: DimensionValue }
    | { type: "fontFamily"; value: string[] }
    | { type: "fontWeight"; value: number }
    | { type: "number"; value: number }
    | { type: "typography"; value: TypographyValue }
  );
