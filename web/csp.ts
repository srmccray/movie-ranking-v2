import csp from "../infra/csp.json";

const directives = csp.directives as Record<string, string[]>;

export function cspHeader(opts: { devNonce?: string } = {}): string {
  const { devNonce } = opts;
  return Object.entries(directives)
    .map(([key, values]) => {
      const list = [...values];
      if (devNonce) {
        if (key === "script-src" || key === "style-src") list.push(`'nonce-${devNonce}'`);
        if (key === "connect-src") list.push("ws:", "wss:");
      }
      return `${key} ${list.join(" ")}`;
    })
    .join("; ");
}
