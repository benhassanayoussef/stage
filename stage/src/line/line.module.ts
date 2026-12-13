import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Line } from './entities/line.entity';
import { LineService } from './line.service';
import { LineController } from './line.controller';

@Module({
  imports: [
    HttpModule.register({ timeout: 60000 }),
    TypeOrmModule.forFeature([Line]),
  ],
  providers: [LineService],
  controllers: [LineController],
  exports: [LineService],
})
export class LineModule {}
