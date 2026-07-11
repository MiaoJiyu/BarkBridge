import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Index,
} from 'typeorm'

@Entity('friends')
@Index('uniq_user_friend', ['userId', 'friendId'], { unique: true })
export class Friend {
  @PrimaryGeneratedColumn()
  id: number

  @Index()
  @Column({ name: 'user_id' })
  userId: number

  @Column({ name: 'friend_id' })
  friendId: number

  @Column({ length: 100, nullable: true })
  remark?: string

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date
}
