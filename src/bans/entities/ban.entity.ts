import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Index,
} from 'typeorm'

export enum BanType {
  IP = 'ip',
  USERNAME = 'username',
}

@Entity('bans')
@Index('idx_type_target', ['type', 'target'])
export class Ban {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ length: 20 })
  type: string // ip / username

  @Column({ length: 50 })
  target: string // IP 地址或用户名

  @Column({ length: 255, nullable: true })
  reason?: string

  @Column({ name: 'operator_id', nullable: true })
  operatorId?: number

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date

  /** 为空则为永久封禁 */
  @Column({ name: 'expires_at', nullable: true })
  expiresAt?: Date
}
