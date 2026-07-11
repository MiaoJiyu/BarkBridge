import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { User } from '../users/entities/user.entity'
import { PushServer } from '../push-servers/entities/push-server.entity'
import { PushHistory } from '../push/entities/push-history.entity'
import { Ban } from '../bans/entities/ban.entity'
import { AdminService } from './admin.service'
import { AdminController } from './admin.controller'
import { UsersModule } from '../users/users.module'
import { FriendsModule } from '../friends/friends.module'
import { PushModule } from '../push/push.module'
import { PushServersModule } from '../push-servers/push-servers.module'
import { BansModule } from '../bans/bans.module'
import { AuditModule } from '../audit/audit.module'
import { AuthModule } from '../auth/auth.module'

@Module({
  imports: [
    TypeOrmModule.forFeature([User, PushServer, PushHistory, Ban]),
    UsersModule,
    FriendsModule,
    PushModule,
    PushServersModule,
    BansModule,
    AuditModule,
    AuthModule,
  ],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
