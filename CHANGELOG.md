# Changelog

## 0.2.0 - 2026-11-21

### Added

- Generated OpenAPI description of the public HTTP API, shipped in the package.
- Public `api-*` response schemas, fixtures, and generated TypeScript and Python models.
- Redocly recommended OpenAPI lint, including relative schema reference resolution.

### Changed

- None to existing schemas.

## 0.1.0 - 2026-11-19

### Added

- JSON Schemas for AI operation requests, submissions, statuses and results, with shared error, provenance and revision reference formats.
- The `system.echo` operation contract for checking the operation pipeline, with input and output schemas.
- Valid and invalid fixtures for every schema and a lockfile that records schema version hashes.
- Generated TypeScript types and an Ajv-backed `validate()` helper, operation validators, schemas and fixtures in `@elcode-org/contracts`.
- Generated Pydantic v2 models and schema and operation model mappings in the installable `elcode-contracts` Python package.
