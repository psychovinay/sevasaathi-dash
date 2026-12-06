# SevaSaathi API (Express)

```
backend/
  .env.example            # copy to .env
  package.json            # yarn start | yarn dev | yarn seed
  src/
    server.js             # boot: HTTP listen, DB connect, auto-seed, graceful shutdown
    app.js                # express app: CORS, JSON, logging, /api router, 404 + error handler
    config/env.js         # single place that reads environment variables
    config/db.js          # Mongoose/Atlas connection with retry + status
    routes/               # index.js mounts resource routers under /api
    controllers/          # request handlers
    models/               # Mongoose schemas
    middleware/           # notFound, requireDb, centralised errorHandler
    utils/                # AppError, asyncHandler
    seed/                 # idempotent reference-data seeds
```

Env: `PORT`, `NODE_ENV`, `MONGODB_URI` (secret), `MONGODB_DB_NAME`, `CORS_ORIGINS`.
