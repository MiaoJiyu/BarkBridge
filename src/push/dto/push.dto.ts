import {
  IsInt,
  IsString,
  IsOptional,
  IsIn,
  IsObject,
  MaxLength,
} from 'class-validator'
import { Type, Transform } from 'class-transformer'

export class PushDto {
  @IsInt()
  receiverId: number

  @IsInt()
  serverId: number

  @IsOptional()
  @IsString()
  @MaxLength(255)
  title?: string

  @IsOptional()
  @IsString()
  @MaxLength(255)
  subtitle?: string

  @IsOptional()
  @IsIn(['txt', 'markdown'])
  contentType?: string

  @IsOptional()
  @IsString()
  body?: string

  @IsOptional()
  @IsObject()
  advanced?: Record<string, any>
}

export class HistoryQueryDto {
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
