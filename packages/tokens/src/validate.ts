import { isRecord, resolveAll } from "./dtcg.js";
import type { TokenTree, TokenType } from "./types.js";

export interface ValidationError {
  /** Dotted token or group path, `(root)` for the document. */
  path: string;
  message: string;
}

const TOKEN_KEYS = new Set([
  "$type",
  "$value",
  "$description",
  "$extensions",
  "$deprecated",
]);
const GROUP_KEYS = new Set([
  "$type",
  "$description",
  "$extensions",
  "$deprecated",
]);
const FORBIDDEN_NAME = /[{}.]/;
const HEX = /^#[0-9a-f]{6}$/;
const TYPOGRAPHY_PROPERTIES = [
  "fontFamily",
  "fontSize",
  "fontWeight",
  "letterSpacing",
  "lineHeight",
] as const;

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function colorErrors(value: unknown): string[] {
  if (!isRecord(value)) return ["color value must be an object"];
  const errors: string[] = [];
  if (value.colorSpace !== "srgb") errors.push('colorSpace must be "srgb"');
  const components = value.components;
  const validComponents =
    Array.isArray(components) &&
    components.length === 3 &&
    components.every((c) => isNumber(c) && c >= 0 && c <= 1);
  if (!validComponents) errors.push("components must be three numbers in 0..1");
  const hex = value.hex;
  if (typeof hex !== "string" || !HEX.test(hex)) {
    errors.push("hex must be a lowercase #rrggbb string");
  } else if (validComponents) {
    const fromComponents = (components as number[])
      .map((c) =>
        Math.round(c * 255)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("");
    if (`#${fromComponents}` !== hex) {
      errors.push(`hex ${hex} does not match components (#${fromComponents})`);
    }
  }
  return errors;
}

function dimensionErrors(value: unknown): string[] {
  if (!isRecord(value)) return ["dimension value must be an object"];
  const errors: string[] = [];
  if (!isNumber(value.value)) errors.push("dimension value must be a number");
  if (value.unit !== "px" && value.unit !== "rem") {
    errors.push('unit must be "px" or "rem"');
  }
  return errors;
}

function typographyErrors(value: unknown): string[] {
  if (!isRecord(value)) return ["typography value must be an object"];
  const errors: string[] = [];
  const subTypes: Record<(typeof TYPOGRAPHY_PROPERTIES)[number], TokenType> = {
    fontFamily: "fontFamily",
    fontSize: "dimension",
    fontWeight: "fontWeight",
    letterSpacing: "dimension",
    lineHeight: "number",
  };
  for (const property of TYPOGRAPHY_PROPERTIES) {
    if (!(property in value)) {
      errors.push(`${property} is required`);
      continue;
    }
    for (const message of valueErrors(subTypes[property], value[property])) {
      errors.push(`${property}: ${message}`);
    }
  }
  for (const key of Object.keys(value)) {
    if (!(TYPOGRAPHY_PROPERTIES as readonly string[]).includes(key)) {
      errors.push(`unknown typography property "${key}"`);
    }
  }
  return errors;
}

function valueErrors(type: TokenType, value: unknown): string[] {
  switch (type) {
    case "color":
      return colorErrors(value);
    case "dimension":
      return dimensionErrors(value);
    case "fontFamily":
      return Array.isArray(value) &&
        value.length > 0 &&
        value.every((family) => typeof family === "string" && family !== "")
        ? []
        : ["fontFamily must be a non-empty string or array of strings"];
    case "fontWeight":
      return isNumber(value) && value >= 1 && value <= 1000
        ? []
        : ["fontWeight must be a number in 1..1000"];
    case "number":
      return isNumber(value) ? [] : ["number value must be a finite number"];
    case "typography":
      return typographyErrors(value);
  }
}

function structureErrors(tree: TokenTree): ValidationError[] {
  const errors: ValidationError[] = [];

  function walk(node: Record<string, unknown>, path: string[]): void {
    const label = path.join(".") || "(root)";
    const isToken = "$value" in node;
    const hasChildren = Object.keys(node).some((key) => !key.startsWith("$"));
    if (!isToken && !hasChildren && path.length > 0) {
      errors.push({ path: label, message: "token has no $value" });
    }
    const allowed = isToken ? TOKEN_KEYS : GROUP_KEYS;
    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith("$")) {
        if (!allowed.has(key)) {
          errors.push({ path: label, message: `unknown key "${key}"` });
        }
        continue;
      }
      if (isToken) {
        errors.push({
          path: label,
          message: `a token cannot contain "${key}"`,
        });
        continue;
      }
      const childPath = [...path, key];
      if (FORBIDDEN_NAME.test(key)) {
        errors.push({
          path: childPath.join("."),
          message: `name "${key}" must not contain "{", "}" or "."`,
        });
      }
      if (isRecord(child)) walk(child, childPath);
      else {
        errors.push({
          path: childPath.join("."),
          message: "a group or token must be an object",
        });
      }
    }
  }

  walk(tree, []);
  return errors;
}

/** Checks a parsed DTCG document against the subset this package supports. Returns every
 *  problem found; an empty list means the tree is valid. */
export function validateTokenTree(tree: unknown): ValidationError[] {
  if (!isRecord(tree)) {
    return [{ path: "(root)", message: "a token file must be an object" }];
  }
  const errors = structureErrors(tree);
  const { tokens, errors: resolutionErrors } = resolveAll(tree);
  for (const error of resolutionErrors) {
    errors.push({ path: error.tokenPath, message: error.detail });
  }
  for (const token of tokens.values()) {
    for (const message of valueErrors(token.type, token.value)) {
      errors.push({ path: token.path.join("."), message });
    }
  }
  return errors;
}
