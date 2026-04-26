import { ConversationSession } from './session.entity';

export abstract class SessionRepository {
  abstract upsert(
    sessionId: string,
    data: { language: string; metadata?: Record<string, unknown> },
  ): Promise<ConversationSession>;

  abstract findBySessionId(
    sessionId: string,
  ): Promise<ConversationSession | null>;

  abstract complete(sessionId: string): Promise<ConversationSession | null>;
}
