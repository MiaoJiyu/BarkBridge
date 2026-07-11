import { Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository, In } from 'typeorm'
import axios from 'axios'
import { PushServer } from './entities/push-server.entity'
import { AesService } from '../common/crypto/aes.service'
import { CreatePushServerDto, UpdatePushServerDto } from './dto/push-server.dto'

export interface SafePushServer {
  id: number
  name: string
  baseUrl: string
  isDefault: number
  verified: number
  createdAt: Date
}

export interface VerifyResult {
  ok: boolean
  message: string
}

@Injectable()
export class PushServersService {
  constructor(
    @InjectRepository(PushServer)
    private readonly repo: Repository<PushServer>,
    private readonly aes: AesService,
  ) {}

  private toSafe(server: PushServer): SafePushServer {
    const { pushKey, ...rest } = server
    void pushKey
    return rest as SafePushServer
  }

  /**
   * 验证推送服务器可用性：直接 GET 服务器根地址，
   * Bark 服务器正常时应返回 200 且响应体包含 "ok"。
   */
  async verifyServer(baseUrl: string): Promise<VerifyResult> {
    const url = baseUrl.replace(/\/+$/, '')
    try {
      const resp = await axios.get(url, {
        timeout: 8000,
        validateStatus: () => true,
      })
      const text =
        typeof resp.data === 'string'
          ? resp.data
          : JSON.stringify(resp.data || '')
      if (resp.status === 200 && /ok/i.test(text)) {
        return { ok: true, message: '服务器连接正常，可正常推送' }
      }
      return {
        ok: false,
        message: `服务器返回 ${resp.status}，${text.slice(0, 80)}`,
      }
    } catch (err: any) {
      return { ok: false, message: '无法连接：' + (err?.message || '未知错误') }
    }
  }

  /** 解密后的内部对象，供推送代理使用 */
  async getOwned(userId: number, id: number): Promise<PushServer | null> {
    const server = await this.repo.findOne({ where: { id, userId } })
    if (server) server.pushKey = this.aes.decrypt(server.pushKey)
    return server
  }

  /** 获取用户默认服务器（解密 key），无则返回 null */
  async getDefault(userId: number): Promise<PushServer | null> {
    const server = await this.repo.findOne({
      where: { userId, isDefault: 1 },
    })
    if (server) server.pushKey = this.aes.decrypt(server.pushKey)
    return server
  }

  /** 管理员视角：返回含解密 key 的全部服务器 */
  async listDecrypted(userId: number): Promise<PushServer[]> {
    const servers = await this.repo.find({
      where: { userId },
      order: { isDefault: 'DESC', id: 'ASC' },
    })
    return servers.map((s) => {
      s.pushKey = this.aes.decrypt(s.pushKey)
      return s
    })
  }

  /** 仅返回服务器名称列表（不含 key / base_url），供选择推送目标 */
  async getServerList(userId: number): Promise<{ id: number; name: string; isDefault: number }[]> {
    const servers = await this.repo.find({
      where: { userId },
      order: { isDefault: 'DESC', id: 'ASC' },
      select: ['id', 'name', 'isDefault'],
    })
    return servers.map((s) => ({
      id: s.id,
      name: s.name,
      isDefault: s.isDefault,
    }))
  }

  async list(userId: number): Promise<SafePushServer[]> {
    const servers = await this.repo.find({
      where: { userId },
      order: { isDefault: 'DESC', id: 'ASC' },
    })
    return servers.map((s) => this.toSafe(s))
  }

  async create(
    userId: number,
    dto: CreatePushServerDto,
  ): Promise<SafePushServer & { verify: VerifyResult }> {
    const count = await this.repo.count({ where: { userId } })
    const isDefault = dto.isDefault ?? count === 0
    if (isDefault) {
      await this.repo.update({ userId }, { isDefault: 0 })
    }
    const server = this.repo.create({
      userId,
      name: dto.name,
      baseUrl: dto.baseUrl.replace(/\/+$/, ''),
      pushKey: this.aes.encrypt(dto.pushKey),
      isDefault: isDefault ? 1 : 0,
    })
    const saved = await this.repo.save(server)
    const verify = await this.verifyServer(saved.baseUrl)
    saved.verified = verify.ok ? 1 : 0
    const final = await this.repo.save(saved)
    return { ...this.toSafe(final), verify }
  }

  async update(
    userId: number,
    id: number,
    dto: UpdatePushServerDto,
  ): Promise<SafePushServer & { verify: VerifyResult }> {
    const server = await this.repo.findOne({ where: { id, userId } })
    if (!server) throw new NotFoundException('推送服务器不存在')

    if (dto.name !== undefined) server.name = dto.name
    if (dto.baseUrl !== undefined)
      server.baseUrl = dto.baseUrl.replace(/\/+$/, '')
    if (dto.pushKey !== undefined)
      server.pushKey = this.aes.encrypt(dto.pushKey)

    if (dto.isDefault === true) {
      await this.repo.update({ userId }, { isDefault: 0 })
      server.isDefault = 1
    } else if (dto.isDefault === false && server.isDefault) {
      server.isDefault = 0
      const promote = await this.repo
        .createQueryBuilder('s')
        .where('s.userId = :uid', { uid: userId })
        .andWhere('s.id != :id', { id })
        .orderBy('s.id', 'ASC')
        .getOne()
      if (promote) await this.repo.update(promote.id, { isDefault: 1 })
    }
    const saved = await this.repo.save(server)
    const verify = await this.verifyServer(saved.baseUrl)
    saved.verified = verify.ok ? 1 : 0
    const final = await this.repo.save(saved)
    return { ...this.toSafe(final), verify }
  }

  async remove(userId: number, id: number): Promise<void> {
    const server = await this.repo.findOne({ where: { id, userId } })
    if (!server) throw new NotFoundException('推送服务器不存在')
    await this.repo.remove(server)
    // 若删除的是默认服务器且仍有其他服务器，提升第一个为默认
    if (server.isDefault) {
      const next = await this.repo.findOne({ where: { userId } })
      if (next) await this.repo.update(next.id, { isDefault: 1 })
    }
  }

  /** 手动重新验证服务器可用性 */
  async verify(
    userId: number,
    id: number,
  ): Promise<SafePushServer & { verify: VerifyResult }> {
    const server = await this.repo.findOne({ where: { id, userId } })
    if (!server) throw new NotFoundException('推送服务器不存在')
    const result = await this.verifyServer(server.baseUrl)
    server.verified = result.ok ? 1 : 0
    const saved = await this.repo.save(server)
    return { ...this.toSafe(saved), verify: result }
  }
}
