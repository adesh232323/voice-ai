import { Injectable, NotFoundException } from '@nestjs/common';
import { SessionRepository } from './session.repository';
import { CreateSessionDto } from './dto/create-session.dto';
import { ConversationEventRepository } from '../conversation-events/conversation-event.repository';
import { AddEventDto } from '../conversation-events/dto/add-event.dto';

@Injectable()
export class SessionsService {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly eventRepository: ConversationEventRepository,
  ) {}

  async createOrUpsert(dto: CreateSessionDto) {
    return this.sessionRepository.upsert(dto.sessionId, {
      language: dto.language,
      metadata: dto.metadata,
    });
  }

  async addEvent(sessionId: string, dto: AddEventDto) {
    const session = await this.sessionRepository.findBySessionId(sessionId);
    if (!session) {
      throw new NotFoundException(`Session with id ${sessionId} not found`);
    }

    return this.eventRepository.addEvent({
      sessionId,
      eventId: dto.eventId,
      type: dto.type,
      payload: dto.payload,
      timestamp: dto.timestamp ? new Date(dto.timestamp) : new Date(),
    });
  }

  async getSessionWithEvents(sessionId: string, page: number, limit: number) {
    const session = await this.sessionRepository.findBySessionId(sessionId);
    if (!session) {
      throw new NotFoundException(`Session with id ${sessionId} not found`);
    }

    const skip = (page - 1) * limit;
    const { events, total } = await this.eventRepository.findBySessionId(
      sessionId,
      skip,
      limit,
    );

    return {
      session,
      events,
      pagination: {
        page,
        limit,
        total,
      },
    };
  }

  async completeSession(sessionId: string) {
    const session = await this.sessionRepository.complete(sessionId);
    if (!session) {
      throw new NotFoundException(`Session with id ${sessionId} not found`);
    }
    return session;
  }
}
