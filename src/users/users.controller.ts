import {
  Controller,
  Get,
  Put,
  Body,
  HttpCode,
  UseGuards,
  NotFoundException,
} from '@nestjs/common'
import { UsersService } from './users.service'
import { AuthService } from '../auth/auth.service'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import { Perms } from '../common/decorators/perms.decorator'
import { UpdateProfileDto } from './dto/update-profile.dto'
import { ChangePasswordDto } from './dto/change-password.dto'
import { SetToggleDto } from './dto/set-toggle.dto'
import { BusinessException } from '../common/exception/business.exception'
import { ErrorCode } from '../common/constants/errors'

@Controller('user')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly authService: AuthService,
  ) {}

  @Get('profile')
  @Perms('api:profile:view')
  async profile(@CurrentUser('id') id: number) {
    const user = await this.usersService.findById(id)
    if (!user) throw new NotFoundException('用户不存在')
    return this.usersService.toSafeUser(user)
  }

  @Put('profile')
  @Perms('api:profile:edit')
  updateProfile(
    @CurrentUser('id') id: number,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(id, dto)
  }

  @Put('password')
  @HttpCode(205)
  @Perms('api:profile:edit')
  async changePassword(
    @CurrentUser('id') id: number,
    @Body() dto: ChangePasswordDto,
  ) {
    await this.usersService.changePassword(id, dto)
    // 改密成功后强制登出所有设备
    await this.authService.logoutAll(id)
    return { message: '密码修改成功，已退出所有设备' }
  }

  @Put('reject-push')
  @Perms('api:profile:edit')
  setRejectPush(
    @CurrentUser('id') id: number,
    @Body() dto: SetToggleDto,
  ) {
    if (!dto.confirmed) {
      throw new BusinessException(ErrorCode.BAD_REQUEST, '请先确认操作')
    }
    return this.usersService.setRejectPush(id, dto.enable)
  }

  @Put('emergency-mode')
  @Perms('api:profile:edit')
  setEmergencyMode(
    @CurrentUser('id') id: number,
    @Body() dto: SetToggleDto,
  ) {
    if (!dto.confirmed) {
      throw new BusinessException(ErrorCode.BAD_REQUEST, '请先确认操作')
    }
    return this.usersService.setEmergencyMode(id, dto.enable)
  }
}
