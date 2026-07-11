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
import { PushServersService } from './push-servers.service'
import { CreatePushServerDto, UpdatePushServerDto } from './dto/push-server.dto'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import { Perms } from '../common/decorators/perms.decorator'

@Controller('user/push-servers')
@UseGuards(JwtAuthGuard)
@Perms('api:push:server:manage')
export class PushServersController {
  constructor(private readonly service: PushServersService) {}

  @Get()
  list(@CurrentUser('id') userId: number) {
    return this.service.list(userId)
  }

  @Post()
  create(
    @CurrentUser('id') userId: number,
    @Body() dto: CreatePushServerDto,
  ) {
    return this.service.create(userId, dto)
  }

  @Put(':id')
  update(
    @CurrentUser('id') userId: number,
    @Param('id') id: string,
    @Body() dto: UpdatePushServerDto,
  ) {
    return this.service.update(userId, Number(id), dto)
  }

  @Delete(':id')
  async remove(
    @CurrentUser('id') userId: number,
    @Param('id') id: string,
  ) {
    await this.service.remove(userId, Number(id))
    return { message: '已删除' }
  }

  @Post(':id/verify')
  verify(
    @CurrentUser('id') userId: number,
    @Param('id') id: string,
  ) {
    return this.service.verify(userId, Number(id))
  }
}
