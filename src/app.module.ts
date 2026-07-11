import { Module, NestModule, MiddlewareConsumer, RequestMethod } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { TypeOrmModule } from '@nestjs/typeorm'
import configuration from './config/configuration'
import { JwtAuthGuard } from './common/guards/jwt-auth.guard'
import { RolesGuard } from './common/guards/roles.guard'
import { RateLimitGuard } from './common/rate-limit/rate-limit.guard'
import { PermissionGuard } from './common/guards/permission.guard'
import { LoggingMiddleware } from './common/logging.middleware'
import { RedisModule } from './common/redis/redis.module'
import { CryptoModule } from './common/crypto/crypto.module'
import { BanMiddleware } from './common/bans/ban.middleware'
import { BanModule } from './common/bans/ban.module'
import { RateLimitService } from './common/rate-limit/rate-limit.service'
import { BootstrapService } from './bootstrap/bootstrap.service'
import { User } from './users/entities/user.entity'
import { UserGroup } from './user-groups/entities/user-group.entity'
import { PushServer } from './push-servers/entities/push-server.entity'
import { Friend } from './friends/entities/friend.entity'
import { FriendRequest } from './friends/entities/friend-request.entity'
import { PushHistory } from './push/entities/push-history.entity'
import { Ban } from './bans/entities/ban.entity'
import { AuditLog } from './audit/entities/audit-log.entity'
import { ApiLog } from './audit/entities/api-log.entity'
import { AuthModule } from './auth/auth.module'
import { UsersModule } from './users/users.module'
import { PushServersModule } from './push-servers/push-servers.module'
import { FriendsModule } from './friends/friends.module'
import { PushModule } from './push/push.module'
import { UserGroupsModule } from './user-groups/user-groups.module'
import { BansModule } from './bans/bans.module'
import { AuditModule } from './audit/audit.module'
import { AdminModule } from './admin/admin.module'
import { HealthController } from './health/health.controller'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      envFilePath: process.env.NODE_ENV === 'production' ? undefined : '.env',
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get('db.host'),
        port: config.get('db.port'),
        username: config.get('db.username'),
        password: config.get('db.password'),
        database: config.get('db.database'),
        charset: 'utf8mb4',
        entities: [
          User,
          UserGroup,
          PushServer,
          Friend,
          FriendRequest,
          PushHistory,
          Ban,
        AuditLog,
        ApiLog,
      ],
        synchronize: config.get('nodeEnv') !== 'production',
        timezone: 'local',
      }),
    }),
    RedisModule,
    CryptoModule,
    AuthModule,
    UsersModule,
    PushServersModule,
    FriendsModule,
    PushModule,
    UserGroupsModule,
    BansModule,
    AuditModule,
    AdminModule,
    BanModule,
  ],
  controllers: [HealthController],
  providers: [
    BootstrapService,
    RateLimitService,
    BanMiddleware,
    // 全局守卫执行顺序：JWT 注入用户 -> 角色校验 -> 细粒度权限 -> 速率限制
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: PermissionGuard },
    { provide: APP_GUARD, useClass: RateLimitGuard },
  ],
})
export class AppModule implements NestModule {
  constructor(private readonly bootstrap: BootstrapService) {}

  async onModuleInit() {
    await this.bootstrap.init()
  }

  configure(consumer: MiddlewareConsumer) {
    // 访问日志中间件需最先执行，方能记录被守卫/封禁拒绝的请求
    consumer
      .apply(LoggingMiddleware)
      .exclude({ path: 'health', method: RequestMethod.GET })
      .forRoutes('*')
    consumer
      .apply(BanMiddleware)
      .exclude({ path: 'health', method: RequestMethod.GET })
      .forRoutes('*')
  }
}
