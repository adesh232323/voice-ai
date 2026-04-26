import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import * as mongoose from 'mongoose';

@Schema({ collection: 'conversation_events', timestamps: false })
export class ConversationEventMongoModel {
  @Prop({ required: true })
  eventId!: string;

  @Prop({ required: true })
  sessionId!: string;

  @Prop({ required: true, enum: ['user_speech', 'bot_speech', 'system'] })
  type!: string;

  @Prop({ type: mongoose.Schema.Types.Mixed, required: true })
  payload!: Record<string, unknown>;

  @Prop({ type: Date, required: true, default: Date.now })
  timestamp!: Date;
}

export type ConversationEventDocument =
  mongoose.HydratedDocument<ConversationEventMongoModel>;

export const ConversationEventSchema = SchemaFactory.createForClass(
  ConversationEventMongoModel,
);

ConversationEventSchema.index({ sessionId: 1, eventId: 1 }, { unique: true });
ConversationEventSchema.index({ sessionId: 1, timestamp: 1 });
