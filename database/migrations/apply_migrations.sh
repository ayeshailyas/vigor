#!/usr/bin/env bash
# Applies migration files in order and skips versions already listed in schema_migrations.
# Usage: DB_HOST=... DB_PORT=3306 DB_USER=... MYSQL_PWD=... ./apply_migrations.sh
# Add a new change as 005_<name>.sql whose last line is: INSERT IGNORE INTO schema_migrations (version) VALUES ('005_<name>');
set -euo pipefail
cd "$(dirname "$0")"
MYSQL=(mysql -h "${DB_HOST:-localhost}" -P "${DB_PORT:-3306}" -u "${DB_USER:?set DB_USER}")
[ "${DB_SSL:-false}" = "true" ] && MYSQL+=(--ssl-mode=REQUIRED)

for f in [0-9][0-9][0-9]_*.sql; do
  version="${f%.sql}"
  applied=0
  if "${MYSQL[@]}" -N -e "SELECT COUNT(*) FROM vigor.schema_migrations WHERE version='${version}'" 2>/dev/null | grep -q '^1$'; then
    applied=1
  fi
  if [ "$applied" -eq 1 ]; then echo "skip   $version"; continue; fi
  echo "apply  $version"
  "${MYSQL[@]}" < "$f"
done
