import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
} from 'typeorm'

export enum FriendRequestStatus {
  PENDING = 0,
  ACCEPTED = 1,
  REJECTED = 2,
}

@Entity('friend_requests')
export class FriendRequest {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ name: 'from_user_id' })
  fromUserId: number

  @Column({ name: 'to_user_id' })
  toUserId: number

  @Column({ length: 255, nullable: true })
  message?: string

  /** 通过后是否通知申请人 */
  @Column({ name: 'notify_on_accept', default: 0 })
  notifyOnAccept: number

  /** 0-待处理 1-通过 2-拒绝 */
  @Column({ default: FriendRequestStatus.PENDING })
  status: number

  @Column({ name: 'handled_at', nullable: true })
  handledAt?: Date

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date
}
