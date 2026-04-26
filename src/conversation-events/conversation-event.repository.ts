import { ConversationEvent } from './conversation-event.entity';

export abstract class ConversationEventRepository {
  abstract addEvent(data: {
    eventId: string;
    sessionId: string;
    type: string;
    payload: Record<string, unknown>;
    timestamp?: Date;
  }): Promise<ConversationEvent>;

  abstract findBySessionId(
    sessionId: string,
    skip: number,
    limit: number,
  ): Promise<{ events: ConversationEvent[]; total: number }>;
}
