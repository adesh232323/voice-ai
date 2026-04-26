import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  ConversationEventMongoModel,
  ConversationEventSchema,
} from './conversation-event.schema';
import { ConversationEventRepository } from './conversation-event.repository';
import { ConversationEventRepositoryMongoose } from './conversation-event.repository.mongoose';

@Module({
  imports: [
    MongooseModule.forFeature([
      {
        name: ConversationEventMongoModel.name,
        schema: ConversationEventSchema,
      },
    ]),
  ],
  providers: [
    {
      provide: ConversationEventRepository,
      useClass: ConversationEventRepositoryMongoose,
    },
  ],
  exports: [ConversationEventRepository],
})
export class ConversationEventsModule {}
