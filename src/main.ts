import { createReadStream } from 'node:fs'
import { mkdir, unlink } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { $ } from 'bun'

import { env } from './env'

function buildS3Client(): S3Client {
  return new S3Client({
    region: env.AWS_REGION,
    credentials: {
      accessKeyId: env.AWS_ACCESS_KEY_ID,
      secretAccessKey: env.AWS_SECRET_ACCESS_KEY_ID,
    },
  })
}

function buildBackupFileName(): string {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
  return `${env.S3_BUCKET_FOLDER}/backup-${timestamp}.tar.gz`
}

async function dumpDatabase(filePath: string): Promise<void> {
  console.log(`Dumping database to ${filePath}...`)

  const extraOptions = env.BACKUP_OPTIONS.trim() ? env.BACKUP_OPTIONS.trim().split(/\s+/) : []

  await $`pg_dump --dbname=${env.BACKUP_DATABASE_URL} --format=tar ${extraOptions} | gzip > ${filePath}`

  console.log('Database dump complete.')
}

async function uploadToS3(filePath: string, key: string): Promise<void> {
  const s3 = buildS3Client()
  const body = createReadStream(filePath)

  console.log(`Uploading ${key} to s3://${env.AWS_BUCKET_NAME}...`)

  await s3.send(
    new PutObjectCommand({
      Bucket: env.AWS_BUCKET_NAME,
      Key: key,
      Body: body,
      ContentType: 'application/gzip',
    })
  )

  console.log(`Upload complete: s3://${env.AWS_BUCKET_NAME}/${key}`)
}

async function removeFile(filePath: string): Promise<void> {
  await unlink(filePath)
  console.log(`Removed temp file: ${filePath}`)
}

export async function runBackup(): Promise<void> {
  const fileName = buildBackupFileName()
  const tmpDir = '/tmp'
  const filePath = join(tmpDir, fileName)

  try {
    await mkdir(dirname(filePath), { recursive: true })
    await dumpDatabase(filePath)
    await uploadToS3(filePath, fileName)
    console.log('Backup process completed successfully.')
  } catch (error) {
    console.error('An error occurred during the backup process:', error)
  } finally {
    await removeFile(filePath).catch((err) =>
      console.warn(`Could not remove temp file ${filePath}:`, err)
    )
  }
}
