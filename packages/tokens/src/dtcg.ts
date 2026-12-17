import { readFile } from "node:fs/promises";
import {
  TOKEN_TYPES,
  type FlatToken,
  type TokenTree,
  type TokenType,
} from "./types.js";

export type {
  ColorValue,
  DimensionValue,
  FlatToken,
  TokenTree,
  TokenType,
  TypographyValue,
} from "./types.js";

/** A token as written in the file, before type inheritance and alias resolution. */
export interface RawToken {
  path: string[];
  /** `$type` of the token or of its closest group; not checked against TOKEN_TYPES. */
  type: string | undefined;
  value: unknown;
  extensions: Record<string, unknown>;
  description: string | undefined;
}

/** Thrown for an unresolvable alias, a cycle or a missing type; carries the token path. */
export class TokenResolutionError extends Error {
  readonly tokenPath: string;
  readonly detail: string;

  constructor(tokenPath: string, detail: string) {
    super(`${tokenPath}: ${detail}`);
    this.name = "TokenResolutionError";
    this.tokenPath = tokenPath;
    this.detail = detail;
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const ALIAS = /^\{([^{}]+)\}$/;

function aliasTarget(value: unknown): string | undefined {
  return typeof value === "string" ? ALIAS.exec(value)?.[1] : undefined;
}

function isTokenType(type: string): type is TokenType {
  return (TOKEN_TYPES as readonly string[]).includes(type);
}

export async function loadTokenFile(path: string | URL): Promise<TokenTree> {
  const parsed: unknown = JSON.parse(await readFile(path, "utf8"));
  if (!isRecord(parsed)) {
    throw new Error(`${String(path)}: a token file must contain a JSON object`);
  }
  return parsed;
}

/** Walks groups depth-first in document order; children that are not objects are skipped
 *  (the validator reports them). */
export function collectRawTokens(tree: TokenTree): RawToken[] {
  const tokens: RawToken[] = [];

  function walk(
    node: Record<string, unknown>,
    path: string[],
    inheritedType: string | undefined,
  ): void {
    const ownType = node.$type;
    const type = typeof ownType === "string" ? ownType : inheritedType;
    if ("$value" in node) {
      const extensions = node.$extensions;
      const description = node.$description;
      tokens.push({
        path,
        type,
        value: node.$value,
        extensions: isRecord(extensions) ? extensions : {},
        description: typeof description === "string" ? description : undefined,
      });
      return;
    }
    for (const [key, child] of Object.entries(node)) {
      if (!key.startsWith("$") && isRecord(child)) {
        walk(child, [...path, key], type);
      }
    }
  }

  walk(tree, [], undefined);
  return tokens;
}

interface Resolved {
  type: TokenType;
  value: unknown;
}

function resolveToken(
  token: RawToken,
  lookup: ReadonlyMap<string, RawToken>,
  stack: readonly string[],
): Resolved {
  const key = token.path.join(".");
  if (stack.includes(key)) {
    throw new TokenResolutionError(
      stack[0] ?? key,
      `alias cycle: ${[...stack, key].join(" -> ")}`,
    );
  }
  const trail = [...stack, key];

  const follow = (reference: string): Resolved => {
    const target = lookup.get(reference);
    if (target === undefined) {
      throw new TokenResolutionError(key, `alias {${reference}} has no target`);
    }
    return resolveToken(target, lookup, trail);
  };

  const reference = aliasTarget(token.value);
  if (reference !== undefined) {
    const target = follow(reference);
    if (token.type === undefined) return target;
    if (!isTokenType(token.type)) {
      throw new TokenResolutionError(key, `unknown $type "${token.type}"`);
    }
    return { type: token.type, value: target.value };
  }

  if (token.type === undefined) {
    throw new TokenResolutionError(key, "no resolvable $type");
  }
  if (!isTokenType(token.type)) {
    throw new TokenResolutionError(key, `unknown $type "${token.type}"`);
  }

  if (token.type === "fontFamily" && typeof token.value === "string") {
    return { type: "fontFamily", value: [token.value] };
  }
  if (token.type === "typography" && isRecord(token.value)) {
    const resolved: Record<string, unknown> = {};
    for (const [property, raw] of Object.entries(token.value)) {
      const nested = aliasTarget(raw);
      const value = nested === undefined ? raw : follow(nested).value;
      resolved[property] =
        property === "fontFamily" && typeof value === "string"
          ? [value]
          : value;
    }
    return { type: "typography", value: resolved };
  }
  return { type: token.type, value: token.value };
}

function indexTokens(tokens: readonly RawToken[]): Map<string, RawToken> {
  return new Map(tokens.map((token) => [token.path.join("."), token]));
}

/** Resolves every token, collecting resolution failures instead of throwing. Value shapes
 *  are not checked here: that is `validateTokenTree`'s job. */
export function resolveAll(tree: TokenTree): {
  tokens: Map<string, FlatToken>;
  errors: TokenResolutionError[];
} {
  const raw = collectRawTokens(tree);
  const lookup = indexTokens(raw);
  const tokens = new Map<string, FlatToken>();
  const errors: TokenResolutionError[] = [];
  for (const token of raw) {
    try {
      const { type, value } = resolveToken(token, lookup, []);
      tokens.set(token.path.join("."), {
        path: token.path,
        type,
        value,
        extensions: token.extensions,
        description: token.description,
      } as FlatToken);
    } catch (error) {
      if (error instanceof TokenResolutionError) errors.push(error);
      else throw error;
    }
  }
  return { tokens, errors };
}

/** Resolved tokens in document order. Throws the first `TokenResolutionError` (dangling
 *  alias, alias cycle, unresolvable type). Validate first: values are trusted. */
export function flattenTokens(tree: TokenTree): FlatToken[] {
  const { tokens, errors } = resolveAll(tree);
  const [first] = errors;
  if (first) throw first;
  return [...tokens.values()];
}
