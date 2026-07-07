import { env } from './src/env'
import { runBackup } from './src/main'
import { runRestore } from './src/restore'

if (env.PROCEDURE === 'backup') {
  await runBackup()
} else if (env.PROCEDURE === 'restore') {
  await runRestore()
} else {
  throw new Error(`Invalid PROCEDURE value: ${env.PROCEDURE}`)
}
