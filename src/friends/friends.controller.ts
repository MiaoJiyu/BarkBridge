import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common'
import { FriendsService } from './friends.service'
import { SendRequestDto, RemarkDto } from './dto/friend.dto'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import { Perms } from '../common/decorators/perms.decorator'

@Controller('friends')
@UseGuards(JwtAuthGuard)
@Perms('api:friend:manage')
export class FriendsController {
  constructor(private readonly service: FriendsService) {}

  @Get()
  list(@CurrentUser('id') userId: number) {
    return this.service.listFriends(userId)
  }

  @Get('search')
  search(
    @Query('username') username: string,
    @CurrentUser('id') userId: number,
  ) {
    return this.service.searchByUsername(username || '', userId)
  }

  @Post('request')
  send(
    @CurrentUser('id') userId: number,
    @Body() dto: SendRequestDto,
  ) {
    return this.service.sendRequest(
      userId,
      dto.username,
      dto.message,
      dto.notifyOnAccept,
    )
  }

  @Get('requests')
  listRequests(@CurrentUser('id') userId: number) {
    return this.service.listRequests(userId)
  }

  @Put('requests/:id/accept')
  accept(
    @Param('id') id: string,
    @CurrentUser('id') userId: number,
  ) {
    return this.service.acceptRequest(Number(id), userId)
  }

  @Put('requests/:id/reject')
  reject(
    @Param('id') id: string,
    @CurrentUser('id') userId: number,
  ) {
    return this.service.rejectRequest(Number(id), userId)
  }

  @Put(':friendId/remark')
  remark(
    @Param('friendId') friendId: string,
    @CurrentUser('id') userId: number,
    @Body() dto: RemarkDto,
  ) {
    return this.service.updateRemark(userId, Number(friendId), dto.remark)
  }

  @Delete(':friendId')
  remove(
    @Param('friendId') friendId: string,
    @CurrentUser('id') userId: number,
  ) {
    return this.service.removeFriend(userId, Number(friendId))
  }

  @Get(':friendId/servers')
  friendServers(
    @Param('friendId') friendId: string,
    @CurrentUser('id') userId: number,
  ) {
    return this.service.friendServers(userId, Number(friendId))
  }
}
