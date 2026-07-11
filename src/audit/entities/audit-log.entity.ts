import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Index,
} from 'typeorm'

@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn()
  id: number

  @Index()
  @Column({ name: 'user_id', nullable: true })
  userId?: number

  @Index()
  @Column({ length: 50 })
  action: string

  @Column({ type: 'text', nullable: true })
  detail?: string

  @Column({ length: 45, nullable: true })
  ip?: string

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date
}
