# Contributing to Affiche

Thanks for wanting to help. Bug reports are the most useful thing right now, while the beta is on —
but patches are welcome too.

## Reporting bugs

Use the [bug report template](../../issues/new?template=bug_report.yml). The version, the media
server, and the logs are what make a report actionable — please fill them in.

Security problems go through [SECURITY.md](SECURITY.md), **not** the issue tracker.

## Before you write code

- **Open an issue first** for anything beyond a small fix. It avoids you building something that
  conflicts with work already planned.
- **Land your change in the right layer.** The backend goes router → service → repository →
  connector → entity, and the frontend goes pages → components → `api`/hooks/types, with pages as
  the composition root. A PR that lands in the wrong layer is the most common reason for a long
  review, so follow the shape of the code already around it.
- **Frontend specifics:** the React Compiler is on, so don't hand-write `useMemo`/`useCallback`;
  styles are CSS Modules; lint must be at zero.

## Development setup

See [Development](README.md#development) in the README.

### Changing a Python dependency

Edit `requirements.in` (runtime) or `requirements-dev.in` (tests and tooling), never the `.txt`
files: those are hash-pinned locks generated from the `.in` files, and the image and CI install
exactly what they pin. Then regenerate both locks from `affiche-backend/` (`uv` is in the dev lock):

```bash
uv pip compile --universal --python-version 3.14 --generate-hashes requirements.in -o requirements.txt
uv pip compile --universal --python-version 3.14 --generate-hashes requirements-dev.in -o requirements-dev.txt
```

Add `--upgrade` to move everything to the latest versions, or `--upgrade-package <name>` for one.
Keep `--universal`: without it, a lock generated on Windows or macOS drops Linux-only packages the
image needs. The image installs wheels only, so a pin with no prebuilt wheel for Python 3.14 on
Linux fails the image build.

## Before opening a PR

Everything must be green — CI runs exactly these:

```bash
cd affiche-backend  && python -m pytest -q                   # venv activated
cd affiche-frontend && npm run test
cd affiche-frontend && npm run build                          # typechecks the tests too
cd affiche-frontend && npm run lint
```

Also:

- **Add tests** for what you changed. Backend route tests use `TestClient` with the
  `authenticated_app` fixture; frontend tests use Vitest with `globals: false` (explicit imports)
  and never assert on CSS class names.
- **A schema change needs an Alembic migration** (`affiche-backend/affiche/alembic/versions/`). The
  app runs `alembic upgrade head` on startup, so a missing migration breaks everyone's upgrade.
- One logical change per PR, and say *why* in the description, not just *what*.

## Commit and PR style

No enforced convention — a clear imperative subject line ("Add season poster reset") is enough.
Explain the reasoning in the body when the change isn't obvious.

## License

Affiche is licensed under **AGPL-3.0**. By contributing, you agree that your contribution is
licensed under the same terms.
