import {
  Controller,
  Post,
  Body,
  HttpCode,
  UseGuards,
} from '@nestjs/common'
import { AuthService } from './auth.service'
import { LoginDto } from './dto/login.dto'
import { RegisterDto } from './dto/register.dto'
import { RefreshDto } from './dto/refresh.dto'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import { Perms } from '../common/decorators/perms.decorator'

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto)
  }

  @Post('register')
  @HttpCode(201)
  async register(@Body() dto: RegisterDto) {
    await this.authService.register(dto)
    return { message: '注册成功，等待管理员审核' }
  }

  @Post('refresh')
  refresh(@Body() dto: RefreshDto) {
    return this.authService.refresh(dto.refreshToken)
  }

  @UseGuards(JwtAuthGuard)
  @Perms('api:auth:logout')
  @Post('logout')
  async logout(
    @CurrentUser('id') userId: number,
    @Body() dto: RefreshDto,
  ) {
    await this.authService.logoutWithToken(dto.refreshToken)
    return { message: '已登出' }
  }

  @UseGuards(JwtAuthGuard)
  @Perms('api:auth:logout')
  @Post('logout-all')
  @HttpCode(205)
  async logoutAll(@CurrentUser('id') userId: number) {
    await this.authService.logoutAll(userId)
    return { message: '已退出所有设备' }
  }
}
