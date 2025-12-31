#!/bin/sh
set -e

if [ -z "${DB_HOST}" ]; then
  echo "[api] DB_HOST is not set" >&2
  exit 1
fi

echo "[api] waiting for postgres at ${DB_HOST}:${DB_PORT:-5432} ..."
until pg_isready -h "${DB_HOST}" -p "${DB_PORT:-5432}" -U "${DB_USERNAME}" >/dev/null 2>&1; do
  sleep 1
done

echo "[api] running migrations ..."
npm run db:migrate

echo "[api] checking if seed is needed ..."
export PGPASSWORD="${DB_PASSWORD}"
USER_COUNT=$(psql -h "${DB_HOST}" -p "${DB_PORT:-5432}" -U "${DB_USERNAME}" -d "${DB_NAME}" -tAc "SELECT COUNT(*) FROM users;" | tr -d '[:space:]')

if [ "${USER_COUNT}" = "0" ] || [ -z "${USER_COUNT}" ]; then
  echo "[api] database looks empty (users=${USER_COUNT:-unknown}); running seed ..."
  npm run db:seed
else
  echo "[api] seed skipped (users=${USER_COUNT})"
fi

echo "[api] starting server ..."
exec npm run start
