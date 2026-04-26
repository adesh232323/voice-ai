import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SessionRepository } from './session.repository';
import { SessionMongoModel, SessionDocument } from './session.schema';
import { ConversationSession, SessionStatus } from './session.entity';

@Injectable()
export class SessionRepositoryMongoose implements SessionRepository {
  constructor(
    @InjectModel(SessionMongoModel.name)
    private readonly sessionModel: Model<SessionDocument>,
  ) {}

  private mapToEntity(doc: SessionDocument): ConversationSession {
    return new ConversationSession({
      sessionId: doc.sessionId,
      status: doc.status as SessionStatus,
      language: doc.language,
      startedAt: doc.startedAt,
      endedAt: doc.endedAt,
      metadata: doc.metadata,
    });
  }

  async upsert(
    sessionId: string,
    data: { language: string; metadata?: Record<string, unknown> },
  ): Promise<ConversationSession> {
    const doc = await this.sessionModel.findOneAndUpdate(
      { sessionId },
      {
        $setOnInsert: {
          sessionId,
          ...data,
          status: 'initiated',
          startedAt: new Date(),
        },
      },
      { upsert: true, returnDocument: 'after' },
    );
    return this.mapToEntity(doc);
  }

  async findBySessionId(
    sessionId: string,
  ): Promise<ConversationSession | null> {
    const doc = await this.sessionModel.findOne({ sessionId });
    if (!doc) return null;
    return this.mapToEntity(doc);
  }

  async complete(sessionId: string): Promise<ConversationSession | null> {
    const doc = await this.sessionModel.findOneAndUpdate(
      { sessionId, status: { $ne: 'completed' } },
      { $set: { status: 'completed', endedAt: new Date() } },
      { returnDocument: 'after' },
    );

    if (!doc) {
      const existing = await this.sessionModel.findOne({ sessionId });
      return existing ? this.mapToEntity(existing) : null;
    }
    return this.mapToEntity(doc);
  }
}
