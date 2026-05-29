import app from "./app.js";
import { env } from "./config/env.js";

const PORT = env.PORT;

app.listen(PORT, () => {
	console.log(`
╔═════════════════════════════════════════════╗
║   StockFlow API                             ║
║   http://localhost:${PORT}                  ║
║   ENV: ${env.NODE_ENV.padEnd(25)}           ║
║   Docs: http://localhost:${PORT}/health     ║
╚═════════════════════════════════════════════╝
`);
});
