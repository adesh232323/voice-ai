import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';

import { DatabaseModule } from './database/database.module';
import { SessionsModule } from './sessions/sessions.module';
import { ConversationEventsModule } from './conversation-events/conversation-events.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    SessionsModule,
    ConversationEventsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
