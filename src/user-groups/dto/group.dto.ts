import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsInt,
  IsObject,
  IsIn,
  MaxLength,
} from 'class-validator'

export class CreateGroupDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  name: string

  @IsOptional()
  @IsInt()
  rps?: number

  @IsOptional()
  @IsInt()
  rpm?: number

  @IsOptional()
  @IsInt()
  rph?: number

  @IsOptional()
  @IsInt()
  rpd?: number

  /** 权限映射：code -> allow | deny */
  @IsOptional()
  @IsObject()
  permissions?: Record<string, 'allow' | 'deny'>

  /** 默认策略 */
  @IsOptional()
  @IsIn(['allow', 'deny'])
  defaultEffect?: 'allow' | 'deny'
}

export class UpdateGroupDto {
  @IsOptional()
  @IsString()
  @MaxLength(50)
  name?: string

  @IsOptional()
  @IsInt()
  rps?: number

  @IsOptional()
  @IsInt()
  rpm?: number

  @IsOptional()
  @IsInt()
  rph?: number

  @IsOptional()
  @IsInt()
  rpd?: number

  /** 权限映射：code -> allow | deny */
  @IsOptional()
  @IsObject()
  permissions?: Record<string, 'allow' | 'deny'>

  /** 默认策略 */
  @IsOptional()
  @IsIn(['allow', 'deny'])
  defaultEffect?: 'allow' | 'deny'
}
