import { createWriteStream } from 'node:fs'
import { mkdir, unlink } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3'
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

async function downloadFromS3(bucket: string, key: string, filePath: string): Promise<void> {
  const s3 = buildS3Client()

  console.log(`Downloading s3://${bucket}/${key}...`)

  const response = await s3.send(
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    })
  )

  if (!response.Body) {
    throw new Error(`Empty response body for s3://${bucket}/${key}`)
  }

  await pipeline(response.Body as Readable, createWriteStream(filePath))

  console.log('Download complete.')
}

async function restoreDatabase(filePath: string): Promise<void> {
  console.log(`Restoring database from ${filePath}...`)

  const extraOptions = env.RESTORE_OPTIONS.trim() ? env.RESTORE_OPTIONS.trim().split(/\s+/) : []

  await $`gunzip -c ${filePath} | pg_restore --dbname=${env.RESTORE_DATABASE_URL} --format=tar ${extraOptions}`

  console.log('Database restore complete.')
}

async function removeFile(filePath: string): Promise<void> {
  await unlink(filePath)
  console.log(`Removed temp file: ${filePath}`)
}

export async function runRestore(): Promise<void> {
  if (!env.RESTORE_S3_PATH) {
    console.log('RESTORE_S3_PATH is not set, skipping restore.')
    return
  }

  const key = env.RESTORE_S3_PATH
  const tmpDir = '/tmp'
  const filePath = join(tmpDir, key)

  try {
    if (!env.RESTORE_S3_BUCKET) {
      throw new Error('RESTORE_S3_BUCKET must be set when RESTORE_S3_PATH is configured.')
    }
    if (!env.RESTORE_DATABASE_URL) {
      throw new Error('RESTORE_DATABASE_URL must be set when RESTORE_S3_PATH is configured.')
    }

    await mkdir(dirname(filePath), { recursive: true })
    await downloadFromS3(env.RESTORE_S3_BUCKET, key, filePath)
    await restoreDatabase(filePath)
    console.log('Restore process completed successfully.')
  } catch (error) {
    console.error('An error occurred during the restore process:', error)
  } finally {
    await removeFile(filePath).catch((err) =>
      console.warn(`Could not remove temp file ${filePath}:`, err)
    )
  }
}
