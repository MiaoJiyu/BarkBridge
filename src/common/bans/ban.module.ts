import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { Ban } from '../../bans/entities/ban.entity'
import { BanService } from './ban.service'

@Module({
  imports: [TypeOrmModule.forFeature([Ban])],
  providers: [BanService],
  exports: [BanService],
})
export class BanModule {}
