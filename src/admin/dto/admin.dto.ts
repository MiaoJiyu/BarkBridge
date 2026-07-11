import {
  IsInt,
  IsOptional,
  IsString,
  IsNotEmpty,
  IsIn,
  IsDateString,
  MaxLength,
} from 'class-validator'
import { Type, Transform } from 'class-transformer'

export class AdminUpdateUserDto {
  @IsOptional()
  @IsString()
  @MaxLength(50)
  nickname?: string

  @IsOptional()
  @IsInt()
  groupId?: number

  @IsOptional()
  @IsIn([0, 1, 2, 3])
  status?: number

  @IsOptional()
  @IsIn([0, 1])
  rejectPush?: number

  @IsOptional()
  @IsIn([0, 1])
  isVirtual?: number

  @IsOptional()
  @IsString()
  @MaxLength(255)
  note?: string
}

export class AdminResetPasswordDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(64)
  newPassword: string
}

export class AdminAddFriendDto {
  @IsInt()
  friendId: number
}

export class AdminHistoryQueryDto {
  @IsOptional()
  @IsInt()
  senderId?: number

  @IsOptional()
  @IsInt()
  receiverId?: number

  @IsOptional()
  @IsString()
  status?: string

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  @Transform(({ value }) => (value === '' || value === undefined || value === null ? undefined : Number(value)))
  page?: number

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  @Transform(({ value }) => (value === '' || value === undefined || value === null ? undefined : Number(value)))
  size?: number
}

export class AdminUserQueryDto {
  @IsOptional()
  @IsString()
  search?: string

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  @Transform(({ value }) => (value === '' || value === undefined || value === null ? undefined : Number(value)))
  status?: number

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  @Transform(({ value }) => (value === '' || value === undefined || value === null ? undefined : Number(value)))
  groupId?: number

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  @Transform(({ value }) => (value === '' || value === undefined || value === null ? undefined : Number(value)))
  page?: number

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  @Transform(({ value }) => (value === '' || value === undefined || value === null ? undefined : Number(value)))
  size?: number
}
