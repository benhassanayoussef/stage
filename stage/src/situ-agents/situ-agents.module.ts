import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SituAgents } from './entities/situ-agent.entity';
import { SituAgentsService } from './situ-agents.service';
import { SituAgentsController } from './situ-agents.controller';

@Module({
  imports: [
    HttpModule.register({ timeout: 60000 }),
    TypeOrmModule.forFeature([SituAgents]),
  ],
  providers: [SituAgentsService],
  controllers: [SituAgentsController],
  exports: [SituAgentsService],
})
export class SituAgentsModule {}
