import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
} from 'typeorm'

@Entity('user_groups')
export class UserGroup {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ length: 50 })
  name: string

  /** 每秒请求数，-1 表示不限制 */
  @Column({ default: -1 })
  rps: number

  /** 每分钟 */
  @Column({ default: -1 })
  rpm: number

  /** 每小时 */
  @Column({ default: -1 })
  rph: number

  /** 每天 */
  @Column({ default: -1 })
  rpd: number

  /** 是否内置组（内置组不可删除） */
  @Column({ name: 'is_system', default: 0 })
  isSystem: number

  /** 默认策略：当权限映射中无明确规则时采用。'allow' | 'deny' */
  @Column({ name: 'default_effect', default: 'allow' })
  defaultEffect: string

  /** 权限映射 JSON：code -> 'allow' | 'deny'，未列出的按 defaultEffect 处理 */
  @Column({ type: 'text', nullable: true })
  permissions?: string
}
