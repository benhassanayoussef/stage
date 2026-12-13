import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Deprotat } from './entities/deprotat.entity';
import { DeprotatService } from './deprotat.service';
import { DeprotatController } from './deprotat.controller';
import { AgentsModule } from '../agents/agents.module';
import { LineModule } from '../line/line.module';

@Module({
  imports: [
    HttpModule.register({ timeout: 60000 }),
    TypeOrmModule.forFeature([Deprotat]),
    AgentsModule,
    LineModule,
  ],
  providers: [DeprotatService],
  controllers: [DeprotatController],
})
export class DeprotatModule {}
