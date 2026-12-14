import type { IncomingMessage, ServerResponse } from 'node:http'
import { createServer } from './server.ts'

const app = createServer()
const ready = app.ready()

export default async function handler(
  request: IncomingMessage,
  response: ServerResponse,
) {
  await ready
  app.server.emit('request', request, response)
}
