import { storytelling } from './storytelling.mjs'
import { vault } from './vault.mjs'

export function api(req, res) {
  if (req.url === '/api/vault') return vault(req, res)
  return storytelling(req, res)
}
