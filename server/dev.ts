/** Local API server. Vite proxies /api here during `npm run dev`. */
import { app } from './app.js'

const port = Number(process.env.API_PORT ?? 8787)
app.listen(port, () => console.log(`API listening on http://localhost:${port}`))
