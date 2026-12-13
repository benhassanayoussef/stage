import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DrFoncAg } from './entities/dr-fonc-ag.entity';
import { DrFoncAgService } from './dr-fonc-ag.service';
import { DrFoncAgController } from './dr-fonc-ag.controller';

@Module({
  imports: [
    HttpModule.register({ timeout: 60000 }),
    TypeOrmModule.forFeature([DrFoncAg]),
  ],
  providers: [DrFoncAgService],
  controllers: [DrFoncAgController],
  exports: [DrFoncAgService],
})
export class DrFoncAgModule {}
