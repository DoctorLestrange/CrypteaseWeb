# Changelog

All notable changes to Cryptease Web are documented in this file.

## [0.1.0] - 2026-11-26

### Added
- **100% Browser-Local Cryptography**: Full client-side authenticated and legacy text encryption with zero network transmission of plaintext, keys, passphrases, or ciphertexts.
- **Full `CE2` Envelope Compatibility**: Supports `AES-256-GCM` (default), `ChaCha20-Poly1305`, `AES-192-GCM`, `AES-128-GCM`, `3DES-168` (`DESede/CBC/PKCS5Padding`), and `DES-56` (`DES/CBC/PKCS5Padding`) with byte-for-byte parity with desktop Cryptease.
- **Secret Key & Passphrase Modes**: Cryptographically random Base64 key generation (including DES/3DES odd-parity and weak-key rejection) plus `PBKDF2-HMAC-SHA256` passphrase derivation (600,000 iterations, random 16-byte salt) and unbiased random passphrase generation.
- **Off-Thread Web Worker Execution**: Runs heavy PBKDF2 and large-payload crypto operations in a dedicated Web Worker with automatic main-thread fallback so the interface stays responsive.
- **Dual Neutral Themes**: True neutral Dark Graphite theme (default) and easy-on-the-eyes Light Off-White theme with instant toggle and theme-matched SVG shield favicon.
- **Local File & Clipboard Workflows**: Drag-and-drop and local file open/save for text, `.enc` ciphertexts, and `.key` files (with strict UTF-8 and size validation), one-click copy/paste, swap, reset, and keyboard shortcuts.
- **Automated Verification**: Unit test suite (`node:test`) covering FIPS 46-3 DES vectors, OpenSSL/Node parity across AEAD and 3DES standards, PBKDF2 parity, tampering detection, and error handling, plus GitHub Actions CI.
