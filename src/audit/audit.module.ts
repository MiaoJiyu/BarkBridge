import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { AuditLog } from './entities/audit-log.entity'
import { ApiLog } from './entities/api-log.entity'
import { AuditService } from './audit.service'
import { AuditController } from './audit.controller'

@Module({
  imports: [TypeOrmModule.forFeature([AuditLog, ApiLog])],
  controllers: [AuditController],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
