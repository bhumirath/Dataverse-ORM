import { DataverseApiClient } from './client.js'

export async function publishAll(client: DataverseApiClient): Promise<void> {
  console.log('  Publishing all customizations...')
  await client.post('/PublishAllXml', {})
  console.log('  Published.')
}
