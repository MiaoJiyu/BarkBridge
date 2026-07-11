import { Module, forwardRef } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { PushHistory } from './entities/push-history.entity'
import { PushService } from './push.service'
import { PushController } from './push.controller'
import { BarkProxyService } from './bark-proxy.service'
import { UsersModule } from '../users/users.module'
import { PushServersModule } from '../push-servers/push-servers.module'
import { FriendsModule } from '../friends/friends.module'

@Module({
  imports: [
    TypeOrmModule.forFeature([PushHistory]),
    UsersModule,
    PushServersModule,
    forwardRef(() => FriendsModule),
  ],
  controllers: [PushController],
  providers: [PushService, BarkProxyService],
  exports: [PushService],
})
export class PushModule {}
