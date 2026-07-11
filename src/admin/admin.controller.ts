import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common'
import { Request } from 'express'
import { AdminService } from './admin.service'
import {
  AdminUpdateUserDto,
  AdminResetPasswordDto,
  AdminAddFriendDto,
  AdminHistoryQueryDto,
  AdminUserQueryDto,
} from './dto/admin.dto'
import { BanDto } from '../bans/dto/ban.dto'
import { CreateUserDto } from '../users/dto/create-user.dto'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { Roles } from '../common/decorators/roles.decorator'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import { Perms } from '../common/decorators/perms.decorator'

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  private ip(req: Request): string {
    return (
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.ip ||
      ''
    )
  }

  @Get('dashboard')
  @Perms('api:admin:dashboard')
  dashboard(@Req() req: Request) {
    return this.admin.dashboard()
  }

  @Get('users')
  @Perms('api:admin:users')
  listUsers(@Query() query: AdminUserQueryDto) {
    return this.admin.listUsers(query)
  }

  @Get('users/:id')
  @Perms('api:admin:users')
  userDetail(@Param('id') id: string) {
    return this.admin.userDetail(Number(id))
  }

  @Put('users/:id')
  @Perms('api:admin:users')
  updateUser(
    @Param('id') id: string,
    @Body() dto: AdminUpdateUserDto,
    @Req() req: Request,
  ) {
    return this.admin.updateUser(Number(id), dto, this.ip(req))
  }

  @Post('users')
  @Perms('api:admin:users')
  createUser(
    @Body() dto: CreateUserDto,
    @Req() req: Request,
  ) {
    return this.admin.createUser(dto, this.ip(req))
  }

  @Put('users/:id/password-reset')
  @Perms('api:admin:users')
  resetPassword(
    @Param('id') id: string,
    @Body() dto: AdminResetPasswordDto,
    @Req() req: Request,
  ) {
    return this.admin.resetPassword(Number(id), dto.newPassword, this.ip(req))
  }

  @Post('users/:id/force-logout')
  @Perms('api:admin:users')
  forceLogout(@Param('id') id: string, @Req() req: Request) {
    return this.admin.forceLogout(Number(id), this.ip(req))
  }

  @Post('users/:id/ban')
  @Perms('api:admin:users')
  banUser(
    @Param('id') id: string,
    @Body() dto: BanDto,
    @CurrentUser('id') operatorId: number,
    @Req() req: Request,
  ) {
    return this.admin.banUser(Number(id), dto, operatorId, this.ip(req))
  }

  @Delete('users/:id/ban')
  @Perms('api:admin:users')
  unbanUser(@Param('id') id: string, @Req() req: Request) {
    return this.admin.unbanUser(Number(id), this.ip(req))
  }

  @Get('users/:id/friends')
  @Perms('api:admin:users')
  userFriends(@Param('id') id: string) {
    return this.admin.userFriends(Number(id))
  }

  @Post('users/:id/friends')
  @Perms('api:admin:users')
  addFriend(
    @Param('id') id: string,
    @Body() dto: AdminAddFriendDto,
    @Req() req: Request,
  ) {
    return this.admin.addFriend(Number(id), dto.friendId, this.ip(req))
  }

  @Delete('users/:id/friends/:friendId')
  @Perms('api:admin:users')
  removeFriend(
    @Param('id') id: string,
    @Param('friendId') friendId: string,
    @Req() req: Request,
  ) {
    return this.admin.removeFriend(Number(id), Number(friendId), this.ip(req))
  }

  @Get('friend-requests')
  @Perms('api:admin:friend-requests')
  friendRequests() {
    return this.admin.listFriendRequests()
  }

  @Put('friend-requests/:id/force-accept')
  @Perms('api:admin:friend-requests')
  forceAccept(@Param('id') id: string, @Req() req: Request) {
    return this.admin.forceAccept(Number(id), this.ip(req))
  }

  @Put('friend-requests/:id/force-reject')
  @Perms('api:admin:friend-requests')
  forceReject(@Param('id') id: string, @Req() req: Request) {
    return this.admin.forceReject(Number(id), this.ip(req))
  }

  @Get('push-history')
  @Perms('api:admin:messages')
  pushHistory(@Query() query: AdminHistoryQueryDto) {
    return this.admin.pushHistory(query)
  }

  @Post('push-history/:id/ban-user')
  @Perms('api:admin:messages')
  banUserFromHistory(
    @Param('id') id: string,
    @Body() dto: BanDto,
    @CurrentUser('id') operatorId: number,
    @Req() req: Request,
  ) {
    return this.admin.banUserFromHistory(
      Number(id),
      dto,
      operatorId,
      this.ip(req),
    )
  }

  @Get('bans')
  @Perms('api:admin:bans')
  listBans() {
    return this.admin.listBans()
  }
}
