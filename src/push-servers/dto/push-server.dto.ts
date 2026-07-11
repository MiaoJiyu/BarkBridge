import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  MaxLength,
  IsUrl,
} from 'class-validator'

export class CreatePushServerDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  baseUrl: string

  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  pushKey: string

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean
}

export class UpdatePushServerDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string

  @IsOptional()
  @IsString()
  @MaxLength(255)
  baseUrl?: string

  @IsOptional()
  @IsString()
  @MaxLength(255)
  pushKey?: string

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean
}
