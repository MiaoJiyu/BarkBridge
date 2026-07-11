import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common'
import { UserGroupsService } from './user-groups.service'
import { CreateGroupDto, UpdateGroupDto } from './dto/group.dto'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { Roles } from '../common/decorators/roles.decorator'
import { PERMISSIONS } from '../common/permissions/permissions'
import { Perms } from '../common/decorators/perms.decorator'

@Controller('admin/groups')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
@Perms('api:admin:groups')
export class UserGroupsController {
  constructor(private readonly service: UserGroupsService) {}

  @Get()
  list() {
    return this.service.list()
  }

  /** 返回权限注册表，供前端渲染权限勾选项 */
  @Get('permissions')
  permissionCatalog() {
    return PERMISSIONS
  }

  @Post()
  create(@Body() dto: CreateGroupDto) {
    return this.service.create(dto)
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateGroupDto) {
    return this.service.update(Number(id), dto)
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.service.remove(Number(id))
    return { message: '已删除用户组' }
  }
}
