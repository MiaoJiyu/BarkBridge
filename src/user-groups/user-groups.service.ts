import { Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { UserGroup } from './entities/user-group.entity'
import { CreateGroupDto, UpdateGroupDto } from './dto/group.dto'
import { BusinessException } from '../common/exception/business.exception'
import { ErrorCode } from '../common/constants/errors'

@Injectable()
export class UserGroupsService {
  constructor(
    @InjectRepository(UserGroup)
    private readonly repo: Repository<UserGroup>,
  ) {}

  list(): Promise<UserGroup[]> {
    return this.repo.find({ order: { id: 'ASC' } })
  }

  async create(dto: CreateGroupDto): Promise<UserGroup> {
    const group = this.repo.create({
      name: dto.name,
      rps: dto.rps ?? -1,
      rpm: dto.rpm ?? -1,
      rph: dto.rph ?? -1,
      rpd: dto.rpd ?? -1,
      isSystem: 0,
      defaultEffect: dto.defaultEffect ?? 'allow',
      permissions: dto.permissions ? JSON.stringify(dto.permissions) : undefined,
    })
    return this.repo.save(group)
  }

  async update(id: number, dto: UpdateGroupDto): Promise<UserGroup> {
    const group = await this.repo.findOne({ where: { id } })
    if (!group) throw new NotFoundException('用户组不存在')
    if (dto.name !== undefined) group.name = dto.name
    if (dto.rps !== undefined) group.rps = dto.rps
    if (dto.rpm !== undefined) group.rpm = dto.rpm
    if (dto.rph !== undefined) group.rph = dto.rph
    if (dto.rpd !== undefined) group.rpd = dto.rpd
    if (dto.defaultEffect !== undefined) group.defaultEffect = dto.defaultEffect
    if (dto.permissions !== undefined)
      group.permissions = JSON.stringify(dto.permissions)
    return this.repo.save(group)
  }

  async remove(id: number): Promise<void> {
    const group = await this.repo.findOne({ where: { id } })
    if (!group) throw new NotFoundException('用户组不存在')
    if (group.isSystem) {
      throw new BusinessException(ErrorCode.FORBIDDEN, '内置用户组不可删除')
    }
    await this.repo.remove(group)
  }
}
