import { app } from './app.js';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';

const server = app.listen(env.PORT, '0.0.0.0', () => {
  console.log(`BOOKSCIAL API listening on port ${env.PORT}`);
});

function shutdown() {
  server.close(() => {
    void prisma.$disconnect();
  });
}

process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
