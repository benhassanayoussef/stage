import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DeprotatModule } from './deprotat/deprotat.module';
import { AgencyModule } from './agency/agency.module';
import { DepartModule } from './depart/depart.module';
import { AgentsModule } from './agents/agents.module';
import { AuthModule } from './auth/auth.module';
import { LineModule } from './line/line.module';
import { DrFonctModule } from './dr-fonct/dr-fonct.module';
import { DrFoncAgModule } from './dr-fonc-ag/dr-fonc-ag.module';
import { SituAgentsModule } from './situ-agents/situ-agents.module';
import { UsersModule } from './users/users.module';
import { RequestsModule } from './requests/requests.module';
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT) || 5432,
      username: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_NAME || 'dbTest',
      entities: [__dirname + '/**/*.entity{.ts,.js}'],
      synchronize: true,
    }),
    DeprotatModule,
    AgencyModule,
    DepartModule,
    AgentsModule,
    AuthModule,
    LineModule,
    DrFonctModule,
    DrFoncAgModule,
    SituAgentsModule,
    UsersModule,
    RequestsModule,
  ],
})
export class AppModule {}
