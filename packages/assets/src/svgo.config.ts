import type { Config } from "svgo";

/** `preset-default` keeps `viewBox` in svgo 4 and does not strip width/height, so both stay
 *  and the intrinsic size is known. The full-size `clipPath` wrapper Figma adds is kept:
 *  svgo has no safe built-in for it and it costs ~100 bytes. Same input, same output. */
export const svgoConfig: Config = {
  plugins: ["preset-default"],
};
