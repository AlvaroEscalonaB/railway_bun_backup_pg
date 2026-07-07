const REQUIRED_VARS = [
  'BACKUP_DATABASE_URL',
  'AWS_BUCKET_NAME',
  'AWS_ACCESS_KEY_ID',
  'AWS_SECRET_ACCESS_KEY_ID',
] as const

function validateEnv() {
  const missing: string[] = []

  for (const key of REQUIRED_VARS) {
    if (!process.env[key]) {
      missing.push(key)
    }
  }

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`)
  }

  return {
    // Optional vars with defaults
    S3_BUCKET_FOLDER: process.env.S3_BUCKET_FOLDER ?? 'backups',
    AWS_REGION: process.env.AWS_REGION ?? 'us-east-1',
    BACKUP_OPTIONS: process.env.BACKUP_OPTIONS ?? '',
    RESTORE_OPTIONS: process.env.RESTORE_OPTIONS ?? '',
    // Optional, nullable vars (restore is skipped when unset)
    RESTORE_S3_PATH: process.env.RESTORE_S3_PATH || null,
    RESTORE_S3_BUCKET: process.env.RESTORE_S3_BUCKET || null,
    RESTORE_DATABASE_URL: process.env.RESTORE_DATABASE_URL || null,
    // Required vars
    BACKUP_DATABASE_URL: process.env.BACKUP_DATABASE_URL as string,
    AWS_BUCKET_NAME: process.env.AWS_BUCKET_NAME as string,
    AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID as string,
    AWS_SECRET_ACCESS_KEY_ID: process.env.AWS_SECRET_ACCESS_KEY_ID as string,
    // Procedure
    PROCEDURE: (process.env.PROCEDURE as 'backup' | 'restore') || 'backup',
  }
}

export const env = validateEnv()
