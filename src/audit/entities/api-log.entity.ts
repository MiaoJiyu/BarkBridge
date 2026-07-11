import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  Index,
  CreateDateColumn,
} from 'typeorm'

/** API 访问日志：记录每一次接口请求的访问情况 */
@Entity('api_logs')
export class ApiLog {
  @PrimaryGeneratedColumn()
  id: number

  @Index()
  @Column({ name: 'user_id', type: 'bigint', nullable: true })
  userId?: number

  @Column({ length: 10 })
  method: string

  @Column({ length: 255 })
  path: string

  @Index()
  @Column({ type: 'int' })
  status: number

  @Column({ name: 'latency_ms', type: 'int' })
  latency: number

  @Column({ length: 45, nullable: true })
  ip?: string

  @Column({ name: 'user_agent', type: 'text', nullable: true })
  userAgent?: string

  @Column({ length: 50, nullable: true })
  action?: string

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date
}
