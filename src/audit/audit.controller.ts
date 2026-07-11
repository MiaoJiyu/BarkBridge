import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import { AuditService } from './audit.service'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { Roles } from '../common/decorators/roles.decorator'
import { Perms } from '../common/decorators/perms.decorator'

@Controller('admin/logs')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
export class AuditController {
  constructor(private readonly service: AuditService) {}

  @Get()
  @Perms('api:admin:logs')
  list(@Query() q: any) {
    return this.service.findApiLogs({
      page: Number(q.page) || 1,
      size: Number(q.size) || 20,
      userId: q.userId ? Number(q.userId) : undefined,
      method: q.method,
      status: q.status ? Number(q.status) : undefined,
      path: q.path,
      from: q.from,
      to: q.to,
    })
  }
}
