import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Depart } from './entities/depart.entity';
import { Deprotat } from '../deprotat/entities/deprotat.entity';
import { AgentsModule } from '../agents/agents.module';
import { LineModule } from '../line/line.module';
import { DepartService } from './depart.service';
import { DepartController } from './depart.controller';

@Module({
  imports: [
    HttpModule.register({ timeout: 60000 }),
    TypeOrmModule.forFeature([Depart, Deprotat]),
    AgentsModule,
    LineModule,
  ],
  providers: [DepartService],
  controllers: [DepartController],
})
export class DepartModule {}
