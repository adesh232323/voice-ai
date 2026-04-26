export type EventType = 'user_speech' | 'bot_speech' | 'system';

export class ConversationEvent {
  eventId!: string;
  sessionId!: string;
  type!: EventType;
  payload!: Record<string, unknown>;
  timestamp!: Date;

  constructor(partial: Partial<ConversationEvent>) {
    Object.assign(this, partial);
  }
}
