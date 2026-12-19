import dns from 'node:dns/promises';
import net from 'node:net';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata',
]);

const BLOCKED_SUFFIXES = ['.localhost', '.local', '.internal', '.arpa'];

function getAllowlistedHosts() {
  const raw = process.env.SSRF_ALLOWLIST_HOSTS || '';
  return new Set(
    raw
      .split(',')
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean)
  );
}

function isBlockedIPv4(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }

  const [a, b] = parts;

  if (a === 0) return true; // 0.0.0.0/8 ("this" network)
  if (a === 10) return true; // 10.0.0.0/8 (RFC1918 private)
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local & cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 (RFC1918 private)
  if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 0 && parts[2] === 2) return true; // 192.0.2.0/24 (TEST-NET-1)
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 (RFC1918 private)
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 (benchmark)
  if (a === 198 && b === 51 && parts[2] === 100) return true; // 198.51.100.0/24
  if (a === 203 && b === 0 && parts[2] === 113) return true; // 203.0.113.0/24
  if (a >= 224) return true; // 224.0.0.0/4 multicast & 240.0.0.0/4 reserved

  return false;
}

function isBlockedIPv6(rawIp) {
  const ip = rawIp.toLowerCase().split('%')[0];

  if (ip === '::' || ip === '::1') return true;

  // Handle IPv4-mapped IPv6 addresses like ::ffff:127.0.0.1 or ::ffff:7f00:1
  if (ip.startsWith('::ffff:')) {
    const mapped = ip.slice(7);
    if (net.isIPv4(mapped)) {
      return isBlockedIPv4(mapped);
    }
    const hexParts = mapped.split(':');
    if (hexParts.length === 2) {
      const high = parseInt(hexParts[0], 16);
      const low = parseInt(hexParts[1], 16);
      if (!Number.isNaN(high) && !Number.isNaN(low)) {
        const ipv4 = `${(high >> 8) & 0xff}.${high & 0xff}.${(low >> 8) & 0xff}.${low & 0xff}`;
        return isBlockedIPv4(ipv4);
      }
    }
  }

  // Unique local (fc00::/7), link-local (fe80::/10), multicast (ff00::/8)
  const firstSegment = parseInt(ip.split(':')[0] || '0', 16);
  if (!Number.isNaN(firstSegment)) {
    if ((firstSegment & 0xfe00) === 0xfc00) return true; // fc00::/7
    if ((firstSegment & 0xffc0) === 0xfe80) return true; // fe80::/10
    if ((firstSegment & 0xff00) === 0xff00) return true; // ff00::/8
  }

  return false;
}

export function isBlockedIpAddress(ip) {
  const version = net.isIP(ip);
  if (version === 4) return isBlockedIPv4(ip);
  if (version === 6) return isBlockedIPv6(ip);
  return true;
}

export async function validateSafeUrl(rawUrl, { requireDnsSuccess = false } = {}) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('URL must be a valid http or https URL.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS protocols are allowed.');
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!hostname) {
    throw new Error('URL hostname is missing.');
  }

  const allowlistedHosts = getAllowlistedHosts();
  if (allowlistedHosts.has(hostname)) {
    return parsed;
  }

  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    BLOCKED_SUFFIXES.some((suffix) => hostname.endsWith(suffix))
  ) {
    throw new Error(`Blocked internal or loopback hostname: ${hostname}`);
  }

  if (net.isIP(hostname)) {
    if (isBlockedIpAddress(hostname)) {
      throw new Error(`Blocked private, loopback, or reserved IP address: ${hostname}`);
    }
    return parsed;
  }

  try {
    const records = await dns.lookup(hostname, { all: true });
    if (!records || records.length === 0) {
      if (requireDnsSuccess) {
        throw new Error(`DNS lookup returned no addresses for ${hostname}`);
      }
      return parsed;
    }

    for (const record of records) {
      if (isBlockedIpAddress(record.address)) {
        throw new Error(
          `Hostname ${hostname} resolved to blocked IP address: ${record.address}`
        );
      }
    }
  } catch (err) {
    if (err.message.includes('resolved to blocked IP')) {
      throw err;
    }
    if (requireDnsSuccess) {
      throw new Error(`DNS resolution failed for ${hostname}: ${err.message}`);
    }
  }

  return parsed;
}
