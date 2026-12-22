// NOTE: keep the '.js' specifier. Vercel's TypeScript bundler resolves it to
// server.ts; a literal '../server.ts' import fails without
// allowImportingTsExtensions and took every /api route down with it (Sep 2026).
import { createServerApp } from '../server.js';

let cachedApp: any = null;

export default async function handler(req: any, res: any) {
  // Normalize req.url if Vercel strips /api prefix during rewrite
  if (req.url && !req.url.startsWith('/api')) {
    req.url = `/api${req.url.startsWith('/') ? '' : '/'}${req.url}`;
  }

  try {
    if (!cachedApp) {
      cachedApp = await createServerApp();
    }
    return cachedApp(req, res);
  } catch (error: any) {
    console.error("Vercel Serverless Function Error:", error);
    res.status(500).json({ error: "Serverless execution failed" });
  }
}
