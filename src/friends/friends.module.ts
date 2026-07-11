import { Module, forwardRef } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Friend } from './entities/friend.entity'
import { FriendRequest } from './entities/friend-request.entity'
import { FriendsService } from './friends.service'
import { FriendsController } from './friends.controller'
import { UsersModule } from '../users/users.module'
import { PushModule } from '../push/push.module'
import { PushServersModule } from '../push-servers/push-servers.module'

@Module({
  imports: [
    TypeOrmModule.forFeature([Friend, FriendRequest]),
    UsersModule,
    PushServersModule,
    forwardRef(() => PushModule),
  ],
  controllers: [FriendsController],
  providers: [FriendsService],
  exports: [FriendsService],
})
export class FriendsModule {}
