import { PrismaClient } from "@prisma/client";

const TRANSIENT_DB_ERROR_PATTERNS = [
  "57P01",
  "E57P01",
  "P1001",
  "P1017",
  "terminating connection due to administrator command",
  "Server has closed the connection",
  "server closed the connection unexpectedly",
  "Connection terminated",
  "Can't reach database server",
  "ECONNRESET",
];

function getErrorText(err: unknown): string {
  if (!err) return "";
  if (typeof err === "string") return err;
  if (err instanceof Error) {
    const code = (err as { code?: string }).code;
    return `${code ? `${code} ` : ""}${err.message}`;
  }
  return String(err);
}

export function isTransientDbConnectionError(err: unknown): boolean {
  const msg = getErrorText(err);
  return TRANSIENT_DB_ERROR_PATTERNS.some((pattern) => msg.includes(pattern));
}

function buildRuntimeDatabaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL?.trim();
  if (!raw) return undefined;

  try {
    const url = new URL(raw);
    if (!url.searchParams.has("connect_timeout")) {
      url.searchParams.set("connect_timeout", "15");
    }
    if (!url.searchParams.has("pool_timeout")) {
      url.searchParams.set("pool_timeout", "20");
    }
    if (!url.searchParams.has("connection_limit")) {
      url.searchParams.set("connection_limit", "5");
    }
    if (url.hostname.includes("-pooler") && !url.searchParams.has("pgbouncer")) {
      url.searchParams.set("pgbouncer", "true");
    }
    return url.toString();
  } catch {
    return raw;
  }
}

export async function withDbRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      if (attempt >= retries || !isTransientDbConnectionError(err)) {
        throw err;
      }
      attempt += 1;
      await new Promise((resolve) => setTimeout(resolve, 150 * attempt));
    }
  }
}

function createBasePrismaClient() {
  const runtimeUrl = buildRuntimeDatabaseUrl();
  const client = new PrismaClient({
    ...(runtimeUrl ? { datasources: { db: { url: runtimeUrl } } } : {}),
    log:
      process.env.NODE_ENV === "development"
        ? ([
            { level: "error", emit: "event" },
            { level: "warn", emit: "stdout" },
          ] as const)
        : ([{ level: "error", emit: "event" }] as const),
  });

  client.$on("error", (event) => {
    if (isTransientDbConnectionError(event.message)) {
      console.warn(
        "[db] PostgreSQL idle connection closed by host; Prisma will reconnect automatically on next query."
      );
      return;
    }
    console.error("[db] Prisma error:", event.message);
  });

  return client;
}

function createExtendedPrismaClient(baseClient: ReturnType<typeof createBasePrismaClient>) {
  return baseClient.$extends({
    query: {
      $allModels: {
        async $allOperations({ args, query }) {
          return withDbRetry(() => query(args), 1);
        },
      },
    },
  });
}

type ExtendedPrismaClient = ReturnType<typeof createExtendedPrismaClient>;

const globalForPrisma = globalThis as unknown as {
  prismaBase: ReturnType<typeof createBasePrismaClient> | undefined;
  prisma: ExtendedPrismaClient | undefined;
};

const basePrisma = globalForPrisma.prismaBase ?? createBasePrismaClient();
export const prisma: ExtendedPrismaClient =
  globalForPrisma.prisma ?? createExtendedPrismaClient(basePrisma);

// Cache singleton in both development and production to prevent connection pool leaks across reloads/workers
globalForPrisma.prismaBase = basePrisma;
globalForPrisma.prisma = prisma;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}
