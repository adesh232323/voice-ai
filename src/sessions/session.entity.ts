export type SessionStatus = 'initiated' | 'active' | 'completed' | 'failed';

export class ConversationSession {
  sessionId!: string;
  status!: SessionStatus;
  language!: string;
  startedAt!: Date;
  endedAt!: Date | null;
  metadata?: Record<string, unknown>;

  constructor(partial: Partial<ConversationSession>) {
    Object.assign(this, partial);
  }
}
