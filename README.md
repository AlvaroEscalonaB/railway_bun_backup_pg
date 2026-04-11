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

## Requirements

- Bun installed.
- `pg_dump` available in the runtime environment.
- AWS credentials with permission to upload objects to the target bucket.

## Environment variables

Required:

- `BACKUP_DATABASE_URL`
- `AWS_BUCKET_NAME`
- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY_ID`

Optional:

- `AWS_REGION` (default: `us-east-1`)
- `BACKUP_OPTIONS` (additional `pg_dump` flags)

Example:

```env
BACKUP_DATABASE_URL=postgresql://user:password@host:5432/dbname
BACKUP_OPTIONS=--no-owner --no-privileges
AWS_REGION=us-east-1
AWS_BUCKET_NAME=my-backups-bucket
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY_ID=...
```

## Run locally

Install dependencies:

```bash
bun install
```

Run backup:

```bash
bun run index.ts
```

## Deploy on Railway

1. Create a new Railway project and connect this repository.
2. In the service variables, add all required environment variables listed above.
3. Ensure the runtime has `pg_dump` available.
4. Set the start command to:

```bash
bun run index.ts
```

5. Run it manually from the Railway service, or configure a Scheduled Job/Cron in Railway to execute this command periodically.

Recommended schedule examples:

- Daily at 02:00 UTC: `0 2 * * *`
- Every 6 hours: `0 */6 * * *`
