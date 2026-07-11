import { IsString, IsOptional, IsIn, IsDateString, MaxLength } from 'class-validator'

export class BanDto {
  @IsIn(['ip', 'username'])
  type: string

  @IsOptional()
  @IsString()
  @MaxLength(50)
  target?: string

  @IsOptional()
  @IsString()
  @MaxLength(255)
  reason?: string

  @IsOptional()
  @IsDateString()
  expiresAt?: string
}
