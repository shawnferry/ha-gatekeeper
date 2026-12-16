# Contributing to ha-gatekeeper

Thanks for your interest in contributing. This project welcomes bug reports, feature requests, documentation improvements, and code contributions.

## Code of Conduct

By participating, you agree to follow `CODE_OF_CONDUCT.md`.

## How to Contribute

1. Search existing issues to avoid duplicates.
1. For bugs, include clear reproduction steps, expected behavior, and logs if relevant.
1. For feature requests, describe the use case and any constraints.
1. For code changes, open a pull request with a focused scope.

## Development Setup

1. Fork the repository and clone your fork.
1. Install dependencies.

```bash
npm install
```

1. Create `packages/server/.env` (see `README.md` for required variables).
1. Initialize the database.

```bash
npm run prisma:generate
npm run prisma:migrate
```

1. Start the dev servers.

```bash
npm run dev
```

## Useful Scripts

- `npm run dev` starts the API server and admin UI.
- `npm run build` builds the web app and server.
- `npm run prisma:generate` generates Prisma client code.
- `npm run prisma:migrate` runs local dev migrations.

## Branching and Pull Requests

This project uses a git-flow style branching model.

- `main` holds released code only. Do not open pull requests against `main`.
- `develop` is the integration branch. **Open all pull requests against `develop`.**
- Create your branch from the latest `develop`, for example `feature/<short-description>` for
  new work or `fix/<short-description>` for bug fixes.
- Maintainers cut releases from `develop` through `release/x.y.z` branches.

If your pull request conflicts with `develop`, rebase onto the latest `develop` (or merge
`develop` into your branch) and resolve the conflicts before asking for review.

### Versions and changelog

Do not bump the add-on `version` in `addons/ha-gatekeeper/config.yaml` in a feature or fix
pull request. Maintainers set the version when preparing a release. You may describe your
change under an "Unreleased" heading in `addons/ha-gatekeeper/CHANGELOG.md`.

## Pull Request Guidelines

1. Keep PRs small and focused on a single change.
1. Update documentation for user-facing changes.
1. Include screenshots or recordings for UI changes.
1. Make sure `npm run build` completes successfully.
1. Make sure the unit tests and, if relevant, the e2e tests pass (see Testing below).
1. If you add new endpoints or behavior, update `README.md` or add relevant docs.

## Testing

Run unit tests per workspace.

```bash
npm run test -w packages/server
npm run test -w packages/web
npm run test -w packages/mcp
```

Run Playwright end-to-end tests.

```bash
npx playwright install chromium
npx playwright install-deps chromium
npm run e2e
```

Add tests alongside any behavior change, especially for security-relevant logic (auth,
permission matching, token handling).

## Security Issues

Please do not open public issues for security vulnerabilities. Follow `SECURITY.md` for reporting.
