import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Index,
} from 'typeorm'

@Entity('push_servers')
export class PushServer {
  @PrimaryGeneratedColumn()
  id: number

  @Index()
  @Column({ name: 'user_id' })
  userId: number

  @Column({ length: 100 })
  name: string

  @Column({ name: 'base_url', length: 255 })
  baseUrl: string

  /** 设备 key，AES 加密存储 */
  @Column({ name: 'push_key', length: 255 })
  pushKey: string

  @Column({ name: 'is_default', default: 0 })
  isDefault: number

  /** 0-未验证 1-已验证可用（创建/更新时自动探测） */
  @Column({ name: 'verified', default: 0 })
  verified: number

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date
}
