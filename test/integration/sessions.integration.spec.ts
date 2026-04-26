/* eslint-disable */
// @ts-nocheck
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { MongooseModule } from '@nestjs/mongoose';
import { SessionsModule } from '../../src/sessions/sessions.module';
import { ConversationEventsModule } from '../../src/conversation-events/conversation-events.module';
import mongoose from 'mongoose';
import * as dotenv from 'dotenv';

dotenv.config();

describe('Sessions (Integration)', () => {
  jest.setTimeout(30000); // 30 seconds to allow for DB connection and teardown

  let app: INestApplication;

  beforeAll(async () => {
    const baseUri = process.env.MONGODB_URI;
    if (!baseUri) {
      throw new Error('MONGODB_URI is required to run integration tests against a real database.');
    }

    // Safely append a test database name so we don't wipe out your real data!
    const url = new URL(baseUri);
    if (url.pathname === '/' || url.pathname === '') {
      url.pathname = '/integration_test_db';
    } else {
      url.pathname = `${url.pathname}_test`;
    }
    const testUri = url.toString();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        MongooseModule.forRoot(testUri),
        SessionsModule,
        ConversationEventsModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    // Clean up collections before starting
    if (mongoose.connection.readyState === 1) {
      const collections = mongoose.connection.collections;
      for (const key in collections) {
        await collections[key].deleteMany({});
      }
    }
  });

  afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
      const collections = mongoose.connection.collections;
      for (const key in collections) {
        await collections[key].deleteMany({});
      }
    }
    await mongoose.disconnect();
    await app.close();
  });

  it('should run full lifecycle: create -> add events -> get with pagination -> complete -> verify idempotency', async () => {
    const sessionId = 'session-123';

    // 1. Create Session
    let res = await request(app.getHttpServer())
      .post('/sessions')
      .send({ sessionId, language: 'en', metadata: { foo: 'bar' } })
      .expect(201);

    expect(res.body.sessionId).toBe(sessionId);
    expect(res.body.status).toBe('initiated');

    // Verify Idempotency on Create
    res = await request(app.getHttpServer())
      .post('/sessions')
      .send({ sessionId, language: 'fr' }) // Change language to see if it upserts
      .expect(201);

    expect(res.body.language).toBe('en'); // Should remain 'en'

    // 2. Add Events
    const events = [
      { eventId: 'e-1', type: 'user_speech', payload: { text: 'Hello' } },
      { eventId: 'e-2', type: 'bot_speech', payload: { text: 'Hi there' } },
      { eventId: 'e-3', type: 'system', payload: { log: 'idle' } },
    ];

    for (const ev of events) {
      await request(app.getHttpServer())
        .post(`/sessions/${sessionId}/events`)
        .send(ev)
        .expect(201);
    }

    // Verify Idempotency on adding event (duplicate)
    await request(app.getHttpServer())
      .post(`/sessions/${sessionId}/events`)
      .send(events[0])
      .expect(201);

    // 3. Get with pagination
    res = await request(app.getHttpServer())
      .get(`/sessions/${sessionId}?page=1&limit=2`)
      .expect(200);

    expect(res.body.session.sessionId).toBe(sessionId);
    expect(res.body.events.length).toBe(2);
    expect(res.body.pagination.total).toBe(3);

    res = await request(app.getHttpServer())
      .get(`/sessions/${sessionId}?page=2&limit=2`)
      .expect(200);

    expect(res.body.events.length).toBe(1);

    // 4. Complete Session
    res = await request(app.getHttpServer())
      .post(`/sessions/${sessionId}/complete`)
      .expect(200);

    expect(res.body.status).toBe('completed');
    expect(res.body.endedAt).toBeDefined();

    // Verify Idempotency on Complete
    const endedAtFirst = res.body.endedAt;
    res = await request(app.getHttpServer())
      .post(`/sessions/${sessionId}/complete`)
      .expect(200);

    expect(res.body.status).toBe('completed');
    expect(res.body.endedAt).toBe(endedAtFirst);
  });
});
