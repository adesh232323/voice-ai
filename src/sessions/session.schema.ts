import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import * as mongoose from 'mongoose';

@Schema({ collection: 'sessions', timestamps: true })
export class SessionMongoModel {
  @Prop({ required: true, unique: true, index: true })
  sessionId!: string;

  @Prop({
    required: true,
    enum: ['initiated', 'active', 'completed', 'failed'],
    default: 'initiated',
  })
  status!: string;

  @Prop({ required: true })
  language!: string;

  @Prop({ required: true, default: Date.now })
  startedAt!: Date;

  @Prop({ type: Date, default: null })
  endedAt!: Date | null;

  @Prop({ type: mongoose.Schema.Types.Mixed })
  metadata?: Record<string, unknown>;
}

export type SessionDocument = mongoose.HydratedDocument<SessionMongoModel>;
export const SessionSchema = SchemaFactory.createForClass(SessionMongoModel);
