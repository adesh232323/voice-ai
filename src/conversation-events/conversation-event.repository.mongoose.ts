import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ConversationEventRepository } from './conversation-event.repository';
import {
  ConversationEventMongoModel,
  ConversationEventDocument,
} from './conversation-event.schema';
import { ConversationEvent, EventType } from './conversation-event.entity';

@Injectable()
export class ConversationEventRepositoryMongoose implements ConversationEventRepository {
  constructor(
    @InjectModel(ConversationEventMongoModel.name)
    private readonly eventModel: Model<ConversationEventDocument>,
  ) {}

  private mapToEntity(doc: ConversationEventDocument): ConversationEvent {
    return new ConversationEvent({
      eventId: doc.eventId,
      sessionId: doc.sessionId,
      type: doc.type as EventType,
      payload: doc.payload,
      timestamp: doc.timestamp,
    });
  }

  async addEvent(data: {
    eventId: string;
    sessionId: string;
    type: string;
    payload: Record<string, unknown>;
    timestamp?: Date;
  }): Promise<ConversationEvent> {
    try {
      const doc = await this.eventModel.create({
        ...data,
        timestamp: data.timestamp || new Date(),
      });
      return this.mapToEntity(doc);
    } catch (error: unknown) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as Record<string, unknown>).code === 11000
      ) {
        const existing = await this.eventModel.findOne({
          sessionId: data.sessionId,
          eventId: data.eventId,
        });
        if (existing) {
          return this.mapToEntity(existing);
        }
      }
      throw error;
    }
  }

  async findBySessionId(
    sessionId: string,
    skip: number,
    limit: number,
  ): Promise<{ events: ConversationEvent[]; total: number }> {
    const [docs, total] = await Promise.all([
      this.eventModel
        .find({ sessionId })
        .sort({ timestamp: 1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.eventModel.countDocuments({ sessionId }).exec(),
    ]);

    return {
      events: docs.map((doc) => this.mapToEntity(doc)),
      total,
    };
  }
}
