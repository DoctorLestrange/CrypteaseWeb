<div align="center">
  <img src="./public/shield-dark.svg" alt="Cryptease logo" width="64" height="64" />
  <h1>Cryptease Web</h1>
  <p>
    <strong>Lightweight, private, browser-local authenticated text encryption &amp; decryption utility.</strong>
  </p>
  <p>
    <a href="https://github.com/DoctorLestrange/CrypteaseWeb/actions/workflows/ci.yml">
      <img src="https://github.com/DoctorLestrange/CrypteaseWeb/actions/workflows/ci.yml/badge.svg" alt="CI" />
    </a>
    <img src="https://img.shields.io/badge/version-v0.1.0-185fd6" alt="Version v0.1.0" />
    <img src="https://img.shields.io/badge/license-MIT-2ea043" alt="MIT License" />
    <img src="https://img.shields.io/badge/privacy-100%25%20browser--local-333333" alt="100% Browser-Local" />
  </p>
  <p>
    <strong>Live Demo:</strong> <a href="https://doctorlestrange.github.io/CrypteaseWeb/" target="_blank">https://doctorlestrange.github.io/CrypteaseWeb/</a>
  </p>
</div>

---

**Cryptease Web** is the web version of **Cryptease**, built for fast, private text encryption directly inside your browser. Every cryptographic operation—key generation, `PBKDF2-HMAC-SHA256` key derivation, encryption, decryption, and local file reading/saving—executes strictly on your device with zero server communication, zero analytics, and zero telemetry.

Ciphertexts use the self-describing **`CE2`** envelope format and are byte-for-byte compatible with the desktop version of Cryptease.

## Key Features

- **100% Client-Side Privacy**: Plaintext, keys, passphrases, and ciphertexts never leave your browser. No backend APIs, no tracking scripts, and `no-referrer` enforced.
- **6 Encryption Standards**: Modern authenticated encryption (AEAD) by default plus legacy compatibility ciphers, all verified against NIST/FIPS vectors and OpenSSL/Node parity tests.
- **Dual Key Modes**:
  - **Secret Key (Base64)**: Cryptographically random key generation (including odd-parity adjustment and weak-key rejection for DES/3DES), paste, mask/reveal, copy, and local `.key` file load/save.
  - **Passphrase (PBKDF2)**: Derives per-message symmetric keys using `PBKDF2-HMAC-SHA256` with **600,000 iterations** and a fresh **16-byte random salt**, plus an unbiased 4×5 character passphrase generator.
- **Responsive Off-Thread Execution**: Runs encryption and decryption in a dedicated Web Worker (with automatic main-thread fallback) so heavy PBKDF2 derivations and large payloads never freeze the interface.
- **Self-Describing `CE2` Detection**: Pasting a `CE2:...` ciphertext automatically identifies the algorithm, key mode, and PBKDF2 iteration count in real time—and validates raw keys against the detected cipher standard.
- **Local File Workflows**: Open or drag-and-drop UTF-8 `.txt`/`.enc` files (up to 10 MiB), load `.key`/`.txt` key files (up to 4 KiB), and save `.enc`/`.txt`/`.key` outputs locally with strict UTF-8 validation.
- **Two Neutral Themes**: Instant toggle between **Dark Graphite** (default, neutral zero-tint dark gray) and **Light Off-White** (low-glare warm paper), with theme-matched favicon and browser toolbar color.

## Supported Encryption Standards

| Standard | Envelope Code | Key Size | IV / Nonce | Integrity | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **AES-256-GCM** | `AES256GCM` | 256-bit (32 B) | 12 bytes (random) | 128-bit AEAD tag | **Default / Recommended** |
| **ChaCha20-Poly1305** | `CHACHA20` | 256-bit (32 B) | 12 bytes (random) | 128-bit Poly1305 tag | **Recommended** |
| **AES-192-GCM** | `AES192GCM` | 192-bit (24 B) | 12 bytes (random) | 128-bit AEAD tag | Supported |
| **AES-128-GCM** | `AES128GCM` | 128-bit (16 B) | 12 bytes (random) | 128-bit AEAD tag | Supported |
| **3DES-168** | `3DES168` | 168-bit (24 B) | 8 bytes (random) | Unauthenticated CBC (PKCS#5) | Legacy compatibility |
| **DES-56** | `DES56` | 56-bit (8 B) | 8 bytes (random) | Unauthenticated CBC (PKCS#5) | Legacy / Weak |

> **Recommendation:** Use **AES-256-GCM** or **ChaCha20-Poly1305** for all new data. `3DES-168` and `DES-56` are provided solely for decrypting or interoperating with legacy messages.

## Interoperable `CE2` Envelope Format

Every encrypted message is encoded as plain ASCII text so it can be safely copied, emailed, or stored in `.enc` / `.txt` files. Whitespace and line wraps inside ciphertexts or Base64 keys are tolerated during decryption.

```text
Secret Key mode:
CE2:<METHOD_CODE>:RAW:<BASE64(iv || ciphertext_with_tag)>

Passphrase mode:
CE2:<METHOD_CODE>:PBKDF2:<ITERATIONS>:<BASE64(salt_16_bytes || iv || ciphertext_with_tag)>
```

- **AEAD ciphers** append the 16-byte authentication tag directly to the ciphertext (`iv || ciphertext || tag`).
- **Legacy CBC ciphers** use PKCS#5/PKCS#7 padding (`iv || cbc_ciphertext`) and enforce strict UTF-8 decoding on decryption.
- **PBKDF2 iteration bounds**: `100,000`–`5,000,000` iterations accepted on decryption (`600,000` default on encryption).

## Cryptography & Browser Architecture

Browsers differ in Web Crypto API coverage—for example, Chromium/BoringSSL intentionally omits 192-bit AES-GCM and does not expose ChaCha20-Poly1305, 3DES, or DES in `crypto.subtle`, and `crypto.subtle` is unavailable on plain-HTTP non-localhost origins. Cryptease Web handles this cleanly without sacrificing compatibility:

- **AES-256-GCM, AES-128-GCM, and PBKDF2-HMAC-SHA256**: Uses native hardware-accelerated Web Crypto (`crypto.subtle`) when available, with automatic fallback to audited pure-TypeScript `@noble/ciphers` and `@noble/hashes`.
- **AES-192-GCM and ChaCha20-Poly1305**: Implemented with audited `@noble/ciphers` for 100% identical behavior across Chromium, Firefox, and Safari.
- **3DES-168 and DES-56**: Pure-TypeScript FIPS 46-3 implementation verified against NIST SP 500-20 vectors and Node/OpenSSL `des-ede3-cbc` byte-for-byte parity tests.
- **Randomness**: All IVs, salts, keys, and unbiased passphrases use `crypto.getRandomValues()`.

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl` / `Cmd` + `Enter` | Encrypt Input Text |
| `Ctrl` / `Cmd` + `Shift` + `Enter` | Decrypt Input Text |
| `Ctrl` / `Cmd` + `O` | Open local text / `.enc` file |
| `Ctrl` / `Cmd` + `S` | Save Output Text locally |
| `Ctrl` / `Cmd` + `Shift` + `S` | Save Secret Key / Passphrase locally |
| `Alt` + `L` | Load Secret Key / Passphrase file |
| `Ctrl` / `Cmd` + `Shift` + `1`–`6` | Switch Encryption Standard |
| `Escape` | Close active dialog or menu |

## Local Development

**Requirements:** Node.js 20+ (Node.js 22 LTS recommended)

```bash
# Install dependencies
npm install

# Start the local development server (http://localhost:3000)
npm run dev

# Run TypeScript type-checking
npm run lint

# Run unit tests (crypto vectors, OpenSSL parity, CE2 edge cases, file helpers)
npm test

# Build static production bundle to ./dist
npm run build

# Preview production bundle locally
npm run preview
```

## Deployment

Cryptease Web compiles to a 100% static bundle in `dist/` with relative asset paths (`base: './'`), so it works on both root domains and repository subpaths without a backend server.

### GitHub Pages (Included Workflow)

This repository includes [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml):

1. Push to `main`.
2. In your GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**.
4. The workflow runs `npm run lint`, `npm test`, and `npm run build`, then publishes `dist/` automatically.

### Static Hosts (Cloudflare Pages, Netlify, Vercel)

- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Recommended headers:** Serve over HTTPS (enables native Web Crypto `crypto.subtle` acceleration and Clipboard API).

## Security & Privacy

Please read [SECURITY.md](SECURITY.md) for our threat model, operational security guidance, and responsible vulnerability disclosure process.

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) and our [Code of Conduct](CODE_OF_CONDUCT.md) before opening a pull request.

## License

Released under the [MIT License](LICENSE). Copyright © 2026 DoctorLestrange.
