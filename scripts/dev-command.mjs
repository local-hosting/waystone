/**
 * Vercel `devCommand` placeholder — must bind $PORT so `vercel dev` can start.
 * Static files + middleware are served by Vercel; this process only satisfies port detection.
 */
import http from 'node:http';

const port = Number(process.env.PORT);
if (!Number.isFinite(port) || port <= 0) {
  console.error('[cdn dev] PORT env var is required');
  process.exit(1);
}

http
  .createServer((_req, res) => {
    res.statusCode = 204;
    res.end();
  })
  .listen(port, () => {
    console.log(`[cdn dev] ready on port ${port}`);
  });
