# bun-backup-pg-railway

This project creates a PostgreSQL backup using `pg_dump`, compresses it with `gzip`, and uploads the resulting `.tar.gz` file to an AWS S3 bucket.

It is built to run as a single Bun script, using async/await end-to-end.

## What it does

1. Validates required environment variables at startup.
2. Runs:

```bash
pg_dump --dbname=<BACKUP_DATABASE_URL> --format=tar <BACKUP_OPTIONS> | gzip > /tmp/backup-<timestamp>.tar.gz
```

3. Uploads the file to `s3://<AWS_BUCKET_NAME>/backup-<timestamp>.tar.gz`.
4. Removes the temporary local file.

It can also restore a dump from S3 back into a PostgreSQL database using `pg_restore` (`bun run restore`):

1. If `RESTORE_S3_PATH` is not set, logs a message and stops — no database is touched.
2. Otherwise, downloads `s3://<RESTORE_S3_BUCKET>/<RESTORE_S3_PATH>`, using the same AWS account/credentials/region as backup (the bucket can differ).
3. Runs:

```bash
gunzip -c /tmp/<RESTORE_S3_PATH> | pg_restore --dbname=<RESTORE_DATABASE_URL> --format=tar <RESTORE_OPTIONS>
```

4. Removes the temporary local file.

## Requirements

- Bun installed.
- `pg_dump` and `pg_restore` available in the runtime environment.
- AWS credentials with permission to upload/download objects to/from the target bucket.

## Environment variables

Required:

- `BACKUP_DATABASE_URL`
- `AWS_BUCKET_NAME`
- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY_ID`

Optional:

- `AWS_REGION` (default: `us-east-1`)
- `BACKUP_OPTIONS` (additional `pg_dump` flags)
- `RESTORE_S3_PATH` — S3 key of the `.tar.gz` dump to restore (e.g. `backups/backup-2026-01-01T00-00-00-000Z.tar.gz`). If unset, `bun run restore` logs a message and stops without touching any database.
- `RESTORE_S3_BUCKET` — bucket to download the dump from. Required only when `RESTORE_S3_PATH` is set. May differ from `AWS_BUCKET_NAME`; it must live in the same AWS account/region and be reachable with the same credentials.
- `RESTORE_DATABASE_URL` — connection string to restore into. Required only when `RESTORE_S3_PATH` is set.
- `RESTORE_OPTIONS` (additional `pg_restore` flags, e.g. `--clean --if-exists --no-owner`)

Example:

```env
BACKUP_DATABASE_URL=postgresql://user:password@host:5432/dbname
BACKUP_OPTIONS=--no-owner --no-privileges
AWS_REGION=us-east-1
AWS_BUCKET_NAME=my-backups-bucket
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY_ID=...

RESTORE_S3_PATH=backups/backup-2026-01-01T00-00-00-000Z.tar.gz
RESTORE_S3_BUCKET=my-other-bucket
RESTORE_DATABASE_URL=postgresql://user:password@host:5432/dbname
```

## Run locally

Install dependencies:

```bash
bun install
```

Run backup:

```bash
bun run backup
```

Run restore:

```bash
bun run restore
```

## Deploy on Railway

1. Create a new Railway project and connect this repository.
2. In the service variables, add all required environment variables listed above.
3. Ensure the runtime has `pg_dump` available.
4. Set the start command to:

```bash
bun run backup
```

5. Run it manually from the Railway service, or configure a Scheduled Job/Cron in Railway to execute this command periodically.

Recommended schedule examples:

- Daily at 02:00 UTC: `0 2 * * *`
- Every 6 hours: `0 */6 * * *`

To restore, set `RESTORE_S3_PATH`, `RESTORE_S3_BUCKET`, and `RESTORE_DATABASE_URL` on the service and trigger a one-off run with:

```bash
bun run restore
```
