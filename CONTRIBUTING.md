# Contributing to Cryptease Web

Thank you for your interest in contributing to **Cryptease Web**!

## Getting Started

1. Fork the repository and clone your fork locally.
2. Ensure you are running **Node.js 20+** (Node.js 22 LTS recommended).
3. Install dependencies and verify everything passes before making changes:

```bash
npm install
npm run lint
npm test
npm run build
```

## Development Workflow

- Start the local development server on `http://localhost:3000`:
  ```bash
  npm run dev
  ```
- Keep all cryptographic operations and file I/O **100% browser-local**—do not introduce external telemetry, analytics, or backend dependencies.
- Maintain exact `CE2` envelope byte-for-byte interoperability with desktop Cryptease across all six supported standards.
- Preserve both themes (**Dark Graphite** with neutral grays and **Light Off-White**) and verify contrast and mobile responsiveness.

## Pull Request Checklist

Before opening a pull request:

1. Run `npm run lint` (zero TypeScript errors).
2. Run `npm test` (all unit tests pass; add regression tests for bug fixes or new crypto/helper behavior).
3. Run `npm run build` (clean production Vite bundle).
4. Update `CHANGELOG.md` and `README.md` if your change affects user-facing behavior or documentation.
5. Keep commits focused and descriptive.

## Security Issues

For security-sensitive bugs, please follow [SECURITY.md](SECURITY.md) rather than opening a public issue or pull request.
