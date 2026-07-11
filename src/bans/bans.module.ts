import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Ban } from './entities/ban.entity'
import { User } from '../users/entities/user.entity'
import { BansService } from './bans.service'
import { UsersModule } from '../users/users.module'
import { AuthModule } from '../auth/auth.module'
import { BanModule } from '../common/bans/ban.module'

@Module({
  imports: [
    TypeOrmModule.forFeature([Ban, User]),
    UsersModule,
    AuthModule,
    BanModule,
  ],
  providers: [BansService],
  exports: [BansService],
})
export class BansModule {}
