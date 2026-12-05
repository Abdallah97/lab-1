export type AppEnvironment = 'development' | 'production' | 'test';

export interface AppConfig {
  nodeEnv: AppEnvironment;
  port: number;
  jwt: {
    secret: string;
    expiresIn: string;
  };
  requestTimeoutMs: number;
}

export default (): AppConfig => {
  const nodeEnv = (process.env.NODE_ENV ?? 'development') as AppEnvironment;

  return {
    nodeEnv,
    port: Number(process.env.PORT ?? 3000),
    jwt: {
      secret:
        process.env.JWT_SECRET ?? 'test-only-fallback-secret-do-not-use-in-prod',
      expiresIn: process.env.JWT_EXPIRES_IN ?? '1h',
    },
    requestTimeoutMs: Number(process.env.REQUEST_TIMEOUT_MS ?? 5000),
  };
};
