import { createServer } from 'node:http'
import { api } from './api.mjs'

createServer(api).listen(Number(process.env.PORT ?? 3000), process.env.HOST ?? '127.0.0.1')
