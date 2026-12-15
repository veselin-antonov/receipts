# Working in this repository

Receipts is a personal grocery price tracker: an `api/` (Spring Boot) and a
`ui/` (React) in one repository. Domain words are defined in `CONTEXT.md`; use
them in code, tests and PRs. Layer rules are in `api/CLAUDE.md` and
`ui/CLAUDE.md`. Setup and commands are in `docs/DEV_SETUP.md` (`make setup`,
`make dev`, `make test`); deployment is in `deploy/README.md`.

## The repository is public

Everything written here, in commits, pull request descriptions and comments, is
public.

- Describe code and generic, reusable usage only. Never write anything specific
  to a particular machine or deployment: home-directory paths, `.env` values or
  which credentials and accounts exist, IP addresses, reverse-proxy host IDs,
  data-migration or switch-over commands for a real server, or counts and other
  details of real user data. Steps like those go to the person you are working
  with directly, not into the repository or a pull request.
- Planning lives outside the repository, in the project's Dart workspace:
  the roadmap, tasks, defects, open questions, decisions that are not ADRs,
  evaluations and research. Record them in Dart; work you notice along the way
  becomes a new Dart item, not a TODO in the code or a doc.
- Docs describe how things are now. History belongs in `CHANGELOG.md`, the ADRs
  and git; see README.md, "Documentation ownership".

## Item codes

Work items are tracked in Dart with a type code: **M** milestone (a release),
**F** feature, **D** defect, **C** chore. `D11` in a comment is a Dart item.
SPEC section numbers (`F2.0a`, `§9.5`) are spec sections, not Dart items.

## From task to pull request

1. Start from one Dart item. Read its "Done when" and any "Open question".
2. Branch from `master`, with the item's Dart task ID in the branch name
   (Dart's "Copy branch name", e.g. `fix/RSGnnE1asZDv-date-picker`), so Dart
   links the PR.
3. Title the PR `<type>: <CODE> <summary>`, a Conventional Commits type then
   the item code: `feat: F12 Search-first landing page`,
   `chore: C3 C15 Spring AI 2.1.0 GA`. CI checks this format.
4. Fill in `.github/pull_request_template.md`: `Fixes F12` with the Dart link,
   what changed, how it was tested.
5. When `master` moves, rebase the branch onto it. Never merge `master` into a
   PR branch. `master` is protected; the maintainer merges.

## Done means

- Every "Done when" line of the item holds, and was checked, not assumed.
- New behaviour has a test; a fixed defect has a test that failed before the fix.
- `make test` passes, and `ci-summary` is green on the PR.
- Docs that describe the changed behaviour (SPEC, API_CONTRACTS, the
  component README) are updated in the same PR, with a `CHANGELOG.md` entry
  under Unreleased for user-visible changes.
- Scanning changes are measured with the harness against ground truth
  ([ADR-0007](docs/adr/0007-how-scanning-changes-are-measured.md)) before
  anything is called better.
