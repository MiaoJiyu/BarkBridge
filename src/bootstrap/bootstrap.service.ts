import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { UserGroup } from '../user-groups/entities/user-group.entity'
import { UsersService } from '../users/users.service'
import { User, UserStatus } from '../users/entities/user.entity'
import { ConfigService } from '@nestjs/config'

const GROUP_PRESETS: Partial<UserGroup>[] = [
  {
    id: 1,
    name: '待审核',
    rps: -1,
    rpm: -1,
    rph: -1,
    rpd: -1,
    isSystem: 1,
    defaultEffect: 'deny',
    permissions: JSON.stringify({
      'api:profile:view': 'allow',
      'api:profile:edit': 'allow',
      'page:profile': 'allow',
    }),
  },
  {
    id: 2,
    name: '普通用户',
    rps: 1,
    rpm: 10,
    rph: 100,
    rpd: 300,
    isSystem: 1,
    defaultEffect: 'allow',
    permissions: JSON.stringify({}),
  },
  {
    id: 3,
    name: '系统管理员',
    rps: 10,
    rpm: -1,
    rph: -1,
    rpd: -1,
    isSystem: 1,
    defaultEffect: 'allow',
    permissions: JSON.stringify({}),
  },
]

@Injectable()
export class BootstrapService {
  constructor(
    private readonly usersService: UsersService,
    @InjectRepository(UserGroup)
    private readonly groupRepo: Repository<UserGroup>,
    private readonly config: ConfigService,
  ) {}

  async init(): Promise<void> {
    await this.seedGroups()
    await this.seedAdmin()
  }

  private async seedGroups(): Promise<void> {
    for (const preset of GROUP_PRESETS) {
      const exists = await this.groupRepo.findOne({ where: { id: preset.id } })
      if (!exists) {
        await this.groupRepo.save(this.groupRepo.create(preset))
      } else if (!exists.permissions) {
        // 仅在首次补齐预设权限，避免覆盖管理员的后续自定义
        exists.permissions = preset.permissions
        exists.defaultEffect = preset.defaultEffect || 'allow'
        await this.groupRepo.save(exists)
      }
    }
  }

  private async seedAdmin(): Promise<void> {
    const username = this.config.get<string>('admin.username')!
    const exists = await this.usersService.findByUsername(username)
    if (!exists) {
      await this.usersService.create({
        username,
        nickname: this.config.get<string>('admin.nickname')!,
        password: this.config.get<string>('admin.password')!,
        groupId: 3,
        status: UserStatus.NORMAL,
      })
      console.log(`[Bootstrap] 已创建默认管理员账号: ${username}`)
    }
  }
}
