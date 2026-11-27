# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `0.1.x` | Yes |

## Security Model & Scope

Cryptease Web is designed as a **zero-backend, browser-local text encryption utility**:

- **No network transmission of secrets**: Plaintext, secret keys, passphrases, and ciphertexts are never sent to any server.
- **Authenticated encryption by default**: `AES-256-GCM` (default), `ChaCha20-Poly1305`, `AES-192-GCM`, and `AES-128-GCM` generate a fresh 12-byte random nonce per message and verify a 128-bit authentication tag before revealing plaintext.
- **Strong key derivation**: Passphrase mode uses `PBKDF2-HMAC-SHA256` with 600,000 iterations and a fresh 16-byte random salt per message.
- **Strict input validation**: File loading enforces size caps (10 MiB text / 4 KiB key) and strict UTF-8 decoding; decryption rejects truncated envelopes, malformed Base64, out-of-range iteration counts, and invalid UTF-8 output.

### What Browser-Based Encryption Cannot Protect Against

As with any client-side web application, security depends on the integrity of the local device and browser environment:

- Compromised operating systems, keyloggers, or malicious browser extensions can inspect page memory, DOM inputs, or clipboard contents.
- JavaScript engines cannot guarantee physical RAM zeroing of immutable JavaScript `string` values (though temporary `Uint8Array` key buffers are explicitly overwritten with zeros in `finally` blocks).
- Legacy ciphers (`3DES-168` and `DES-56`) are unauthenticated CBC modes included solely for compatibility with older ciphertexts and should not be used to protect sensitive new data.
- Always host and access Cryptease Web over **HTTPS** so browsers enable hardware-accelerated `crypto.subtle` and protect static assets from in-transit tampering.

## Reporting a Vulnerability

If you discover a security vulnerability in Cryptease Web, please **do not** open a public GitHub issue.

Instead, report it privately via **GitHub Security Advisories**:
1. Go to the [CrypteaseWeb Security tab](https://github.com/DoctorLestrange/CrypteaseWeb/security/advisories).
2. Click **Report a vulnerability**.
3. Include a clear description, affected version, reproduction steps or proof of concept, and suggested mitigation if known.

Reports are reviewed promptly, and confirmed fixes will be coordinated before public disclosure.
