import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Index,
} from 'typeorm'

export enum PushStatus {
  SUCCESS = 'success',
  FAILED = 'failed',
  REJECTED = 'rejected',
  SECURITY_BLOCKED = 'security_blocked',
}

@Entity('push_history')
@Index('idx_sender_created', ['senderId', 'createdAt'])
export class PushHistory {
  @PrimaryGeneratedColumn()
  id: number

  @Index()
  @Column({ name: 'sender_id' })
  senderId: number

  @Index()
  @Column({ name: 'receiver_id' })
  receiverId: number

  @Column({ name: 'server_id', nullable: true })
  serverId?: number

  @Column({ length: 255, nullable: true })
  title?: string

  @Column({ length: 255, nullable: true })
  subtitle?: string

  @Column({ type: 'text', nullable: true })
  body?: string

  @Column({ type: 'text', nullable: true })
  markdown?: string

  @Column({ name: 'content_type', length: 10, default: 'txt' })
  contentType: string

  @Column({ name: 'advanced_params', type: 'json', nullable: true })
  advancedParams?: Record<string, any>

  @Column({ name: 'response_code', nullable: true })
  responseCode?: number

  @Column({ name: 'response_body', type: 'text', nullable: true })
  responseBody?: string

  @Column({ name: 'error_message', length: 500, nullable: true })
  errorMessage?: string

  @Column({ default: PushStatus.FAILED })
  status: string

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date
}
