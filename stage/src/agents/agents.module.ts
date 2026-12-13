import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Agent } from './entities/agent.entity';
import { AgentService } from './agents.service';
import { AgentsController } from './agents.controller';
import { SituAgentsModule } from '../situ-agents/situ-agents.module';
import { DrFoncAgModule } from '../dr-fonc-ag/dr-fonc-ag.module';
import { DrFonctModule } from '../dr-fonct/dr-fonct.module';

@Module({
  imports: [
    HttpModule.register({ timeout: 60000 }),
    TypeOrmModule.forFeature([Agent]),
    SituAgentsModule,
    DrFoncAgModule,
    DrFonctModule,
  ],
  providers: [AgentService],
  controllers: [AgentsController],
  exports: [AgentService],
})
export class AgentsModule {}
