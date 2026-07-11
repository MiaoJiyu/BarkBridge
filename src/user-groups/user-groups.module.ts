import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { UserGroup } from './entities/user-group.entity'
import { UserGroupsService } from './user-groups.service'
import { UserGroupsController } from './user-groups.controller'

@Module({
  imports: [TypeOrmModule.forFeature([UserGroup])],
  controllers: [UserGroupsController],
  providers: [UserGroupsService],
  exports: [UserGroupsService, TypeOrmModule.forFeature([UserGroup])],
})
export class UserGroupsModule {}
