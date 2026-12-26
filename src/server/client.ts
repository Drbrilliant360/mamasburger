import { isIP } from "node:net";

/** How many proxies in front of the app are ours. 0 means X-Forwarded-For cannot be trusted. */
export function trustedHops(): number {
  const hops = Number(process.env.TRUST_PROXY);
  return Number.isInteger(hops) && hops > 0 ? hops : 0;
}

/**
 * The caller's address for rate limits, or null when it cannot be known. Each proxy appends the address
 * it saw, so only the entries our own proxies added, counted from the right, are true. Next does not
 * expose the socket address, and passes on a client's own X-Forwarded-For unchanged.
 */
export function clientAddress(request: Request): string | null {
  const hops = trustedHops();
  if (!hops) return null;
  const raw = request.headers.get("x-forwarded-for")?.split(",").at(-hops)?.trim();
  if (!raw) return null;
  const address = raw.replace(/^::ffff:(?=\d+\.)/i, "");
  // This machine: the proxy did not pass on the visitor's address, and Next filled in the proxy's own.
  if (address === "::1" || (isIP(address) === 4 && address.startsWith("127."))) return null;
  if (isIP(address) === 4) return address;
  // One IPv6 customer usually holds a whole /64, so count that as one caller.
  return isIP(address) === 6 ? network64(address) : null;
}

function network64(address: string): string {
  const [head = "", tail] = address.toLowerCase().split("%")[0]!.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const groups =
    tail === undefined ? left : [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
  return groups.slice(0, 4).map((g) => Number.parseInt(g, 16).toString(16)).join(":") + "::/64";
}
