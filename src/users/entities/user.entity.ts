import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm'
import { UserGroup } from '../../user-groups/entities/user-group.entity'

export enum UserStatus {
  PENDING = 0, // 待审核
  NORMAL = 1, // 正常
  EMERGENCY = 2, // 紧急安全模式
  BANNED = 3, // 封禁(username)
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ length: 50, unique: true })
  username: string

  @Column({ length: 50 })
  nickname: string

  @Column({ name: 'password_hash', length: 255 })
  passwordHash: string

  @ManyToOne(() => UserGroup, { eager: false })
  @JoinColumn({ name: 'group_id' })
  group?: UserGroup

  /** 虚拟字段：便于按列过滤与 JWT 载荷读取，不单独建列 */
  get groupId(): number {
    return this.group?.id ?? 1
  }

  /** 0-待审核 1-正常 2-紧急安全模式 3-封禁(username) */
  @Column({ default: UserStatus.PENDING })
  status: number

  /**
   * 安全版本号：每次强制登出/封禁/紧急模式/改密时自增，
   * 使所有已签发的 access/refresh 令牌失效，实现真正的「服务端登出」。
   */
  @Column({ name: 'security_version', default: 0 })
  securityVersion: number

  /** 0-允许推送 1-拒绝推送 */
  @Column({ name: 'reject_push', default: 0 })
  rejectPush: number

  /** 0-普通 1-虚拟(不可登录) */
  @Column({ name: 'is_virtual', default: 0 })
  isVirtual: number

  /** 管理员备注 */
  @Column({ length: 255, nullable: true })
  note?: string

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date
}
