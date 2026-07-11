import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common'
import { PushService } from './push.service'
import { PushDto, HistoryQueryDto } from './dto/push.dto'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import { Perms } from '../common/decorators/perms.decorator'

@Controller('push')
@UseGuards(JwtAuthGuard)
export class PushController {
  constructor(private readonly service: PushService) {}

  @Post()
  @Perms('api:push:send')
  push(@CurrentUser('id') userId: number, @Body() dto: PushDto) {
    return this.service.push(userId, dto)
  }

  @Get('history')
  @Perms('api:history:view')
  history(
    @CurrentUser('id') userId: number,
    @Query() query: HistoryQueryDto,
  ) {
    return this.service.getHistory(
      userId,
      query.page || 1,
      query.size || 10,
    )
  }

  @Get('history/:id')
  @Perms('api:history:view')
  detail(
    @CurrentUser('id') userId: number,
    @Param('id') id: string,
  ) {
    return this.service.getHistoryDetail(userId, Number(id))
  }
}
