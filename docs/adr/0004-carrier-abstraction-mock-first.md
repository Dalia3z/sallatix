# ADR-0004: Carrier abstraction with mock-first, Digylog unverified

- **Status:** Accepted
- **Date:** 2026-10-21

## Context

The specification requires a provider-neutral carrier interface and warns
against fabricating carrier capabilities, prices, or statuses. A Digylog
representative made preliminary claims (coverage, ~20–45 MAD pricing, ~48/72h
COD remittance, an "API"), but no official documentation or credentials were
provided.

## Decision

- Define a provider-neutral carrier adapter interface (create/track/cancel/
  quote/evidence/COD, each with explicit capability availability).
- Build and test against a **mock carrier** first.
- Normalize provider statuses into an internal model while always preserving
  the original status at the event level.
- **Do not fabricate a Digylog status mapping.** The Digylog status map is
  intentionally empty and every Digylog status normalizes to `UNKNOWN` until
  the official documentation verifies the vocabulary (spec 11.9).

## Consequences

- Development and tests are not blocked on Digylog.
- No unverified vendor claim is hard-coded as fact.
- The platform never presents an unsupported carrier capability as operational.
- Adding the real Digylog adapter later is a bounded, isolated change.
