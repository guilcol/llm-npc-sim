import { createServer } from 'node:http'

const PORT = 3001

const provider = (process.argv[2] ?? process.env.PROVIDER)?.toUpperCase()
if (!provider) throw new Error('provider not set: pass it as an argument or set PROVIDER')

const apiKey = process.env[`${provider}_API_KEY`]
const model = process.env[`${provider}_MODEL`]
if (!apiKey) throw new Error(`${provider}_API_KEY is missing`)
if (!model) throw new Error(`${provider}_MODEL is missing`)

createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/api/llm') {
    let body = ''
    for await (const chunk of req) body += chunk
    const input = JSON.parse(body || '{}')

    // TODO: call the LLM
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ echo: input }))
    return
  }

  res.writeHead(404).end()
}).listen(PORT, () => console.log(`llm server on :${PORT} (${provider.toLowerCase()}, ${model})`))
