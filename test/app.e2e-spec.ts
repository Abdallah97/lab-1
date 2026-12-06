import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from './../src/app.module.js';
import { setupSwagger } from './../src/config/swagger.config.js';

interface Envelope<T> {
  success: boolean;
  data: T;
  meta?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
  requestId: string | null;
  timestamp: string;
}

interface AuthPayload {
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
    isActive: boolean;
  };
  accessToken: string;
}

describe('User Management API (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let memberToken: string;
  let memberId: number;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    setupSwagger(app);
    await app.init();

    const adminLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@example.com', password: 'Admin123!' })
      .expect(200);

    adminToken = (adminLogin.body as Envelope<AuthPayload>).data.accessToken;

    const registerRes = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        name: 'E2E Member',
        email: 'e2e.member@example.com',
        password: 'Password123!',
      })
      .expect(201);

    const regBody = registerRes.body as Envelope<AuthPayload>;
    memberToken = regBody.data.accessToken;
    memberId = regBody.data.user.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('serves public health routes with requestId correlation header and envelope', async () => {
    const res = await request(app.getHttpServer())
      .get('/health')
      .set('x-request-id', 'trace-123')
      .expect(200);

    expect(res.headers['x-request-id']).toBe('trace-123');
    const body = res.body as Envelope<{ status: string }>;
    expect(body.success).toBe(true);
    expect(body.requestId).toBe('trace-123');
    expect(body.data.status).toBe('ok');
  });

  it('enforces authentication and rejects inactive accounts', async () => {
    await request(app.getHttpServer()).get('/auth/profile').expect(401);

    const profile = await request(app.getHttpServer())
      .get('/auth/profile')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(200);

    expect((profile.body as Envelope<{ email: string }>).data.email).toBe(
      'e2e.member@example.com',
    );

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'bob@example.com', password: 'Member123!' })
      .expect(401);
  });

  it('rejects non-whitelisted properties during validation', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        name: 'Hacker',
        email: 'hacker@example.com',
        password: 'Password123!',
        role: 'admin',
      })
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.statusCode).toBe(400);
  });

  it('enforces RBAC on /users endpoints and prevents self-role escalation', async () => {
    await request(app.getHttpServer())
      .get('/users')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get('/users/1')
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(403);

    await request(app.getHttpServer())
      .get(`/users/${memberId}`)
      .set('Authorization', `Bearer ${memberToken}`)
      .expect(200);

    await request(app.getHttpServer())
      .patch(`/users/${memberId}`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ role: 'admin' })
      .expect(403);

    const updatedSelf = await request(app.getHttpServer())
      .patch(`/users/${memberId}`)
      .set('Authorization', `Bearer ${memberToken}`)
      .send({ name: 'E2E Member Updated' })
      .expect(200);

    expect(
      (updatedSelf.body as Envelope<{ name: string }>).data.name,
    ).toBe('E2E Member Updated');
  });

  it('supports admin search, filtering, sorting, pagination, CRUD, and uniform errors', async () => {
    const listRes = await request(app.getHttpServer())
      .get('/users?role=member&isActive=false&page=1&limit=5&sortBy=name&sortOrder=desc')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const listBody = listRes.body as Envelope<Array<{ email: string }>>;
    expect(listBody.data).toHaveLength(1);
    expect(listBody.data[0]?.email).toBe('bob@example.com');
    expect(listBody.meta?.total).toBe(1);

    const createdRes = await request(app.getHttpServer())
      .post('/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Created By Admin',
        email: 'created.admin@example.com',
        password: 'Password123!',
        role: 'member',
      })
      .expect(201);

    const createdId = (createdRes.body as Envelope<{ id: number }>).data.id;

    await request(app.getHttpServer())
      .post('/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Duplicate',
        email: 'created.admin@example.com',
        password: 'Password123!',
      })
      .expect(409);

    await request(app.getHttpServer())
      .get('/users/abc')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(400);

    await request(app.getHttpServer())
      .get('/users/0')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(400);

    await request(app.getHttpServer())
      .get('/users/9999')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);

    const deletedRes = await request(app.getHttpServer())
      .delete(`/users/${createdId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(
      (deletedRes.body as Envelope<{ deleted: boolean }>).data.deleted,
    ).toBe(true);
  });

  it('serves Swagger UI at /docs and OpenAPI JSON at /docs-json publicly', async () => {
    await request(app.getHttpServer()).get('/docs').expect(200);

    const specRes = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);

    const spec = specRes.body as {
      openapi: string;
      paths: Record<string, unknown>;
      components?: { securitySchemes?: Record<string, unknown> };
    };
    expect(spec.openapi).toMatch(/^3\./);
    expect(spec.paths['/users']).toBeDefined();
    expect(spec.paths['/auth/login']).toBeDefined();
    expect(spec.components?.securitySchemes?.bearer).toBeDefined();
  });
});
