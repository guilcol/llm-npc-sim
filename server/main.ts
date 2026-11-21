import { createServer } from 'node:http'

const PORT = 3001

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
}).listen(PORT, () => console.log(`llm server on :${PORT}`))
