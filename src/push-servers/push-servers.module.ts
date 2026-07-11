import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { PushServer } from './entities/push-server.entity'
import { PushServersService } from './push-servers.service'
import { PushServersController } from './push-servers.controller'

@Module({
  imports: [TypeOrmModule.forFeature([PushServer])],
  controllers: [PushServersController],
  providers: [PushServersService],
  exports: [PushServersService],
})
export class PushServersModule {}
