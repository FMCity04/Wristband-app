import { hmac } from '@noble/hashes/hmac';
import { sha256 } from '@noble/hashes/sha256';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils';

// Must match verify_pass in the database: first 16 hex chars of HMAC-SHA256(seed, message).
export const sign = (seed, msg) =>
  bytesToHex(hmac(sha256, utf8ToBytes(seed), utf8ToBytes(msg))).slice(0, 16);

export const codeOf = (sig) => String(parseInt(sig.slice(0, 6), 16) % 1000).padStart(3, '0');

export const hueOf = (id) => ([...id].reduce((a, c) => a + c.charCodeAt(0), 0) * 7) % 360;

export const shortId = (id) => id.slice(-4).toUpperCase();
