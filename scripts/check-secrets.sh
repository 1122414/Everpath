#!/usr/bin/env bash
# Keep this script LF-only so Windows worktrees can execute it through Bash.

set -euo pipefail

cd "$(dirname "$0")/.."

if ! command -v rg >/dev/null 2>&1; then
  echo "Secret scan requires ripgrep (rg)." >&2
  exit 1
fi

secret_pattern='(sk-(live|proj|svcacct)-[A-Za-z0-9_-]{16,}|sb_secret_[A-Za-z0-9_-]{16,}|-----BEGIN ([A-Z ]+ )?PRIVATE KEY-----|eyJ[A-Za-z0-9_-]{16,}\.eyJ[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,})'
scan_args=(
  --hidden
  --glob '!.git/**'
  --glob '!node_modules/**'
  --glob '!.next/**'
  --glob '!coverage/**'
  --glob '!playwright-report/**'
  --glob '!test-results/**'
  --glob '!scripts/check-secrets.sh'
)

if rg --quiet "${scan_args[@]}" --regexp "$secret_pattern" .; then
  echo "Secret scan failed. Potential credentials were found in:"
  rg --files-with-matches "${scan_args[@]}" --regexp "$secret_pattern" .
  exit 1
fi

echo "Secret scan passed."
