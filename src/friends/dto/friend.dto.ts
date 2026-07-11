import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  MaxLength,
} from 'class-validator'

export class SendRequestDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  username: string

  @IsOptional()
  @IsString()
  @MaxLength(255)
  message?: string

  @IsOptional()
  @IsBoolean()
  notifyOnAccept?: boolean
}

export class RemarkDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  remark?: string
}
