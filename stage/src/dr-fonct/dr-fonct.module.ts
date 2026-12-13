import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Drfonct } from './entities/dr-fonct.entity';
import { DrFonctService } from './dr-fonct.service';
import { DrFonctController } from './dr-fonct.controller';

@Module({
  imports: [
    HttpModule.register({ timeout: 60000 }),
    TypeOrmModule.forFeature([Drfonct]),
  ],
  providers: [DrFonctService],
  controllers: [DrFonctController],
  exports: [DrFonctService],
})
export class DrFonctModule {}
