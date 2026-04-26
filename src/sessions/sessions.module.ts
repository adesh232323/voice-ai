import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SessionMongoModel, SessionSchema } from './session.schema';
import { SessionRepository } from './session.repository';
import { SessionRepositoryMongoose } from './session.repository.mongoose';
import { SessionsService } from './sessions.service';
import { SessionsController } from './sessions.controller';
import { ConversationEventsModule } from '../conversation-events/conversation-events.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: SessionMongoModel.name, schema: SessionSchema },
    ]),
    ConversationEventsModule,
  ],
  controllers: [SessionsController],
  providers: [
    SessionsService,
    {
      provide: SessionRepository,
      useClass: SessionRepositoryMongoose,
    },
  ],
  exports: [SessionsService, SessionRepository],
})
export class SessionsModule {}
