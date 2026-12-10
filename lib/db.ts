export function isDatabaseConfigured(): boolean {
  return true;
}

export async function connectDB(): Promise<true> {
  return true;
}

export function getDatabaseStatus() {
  return {
    configured: isDatabaseConfigured(),
    state: "connected",
    lastError: null,
  };
}
