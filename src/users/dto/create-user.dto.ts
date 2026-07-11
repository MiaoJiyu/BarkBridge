import {
  IsString,
  IsNotEmpty,
  IsOptional,
  MinLength,
  MaxLength,
  IsInt,
  IsIn,
} from 'class-validator'

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  username: string

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  nickname: string

  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  @MaxLength(64)
  password: string

  @IsOptional()
  @IsInt()
  groupId?: number

  @IsOptional()
  @IsIn([0, 1])
  isVirtual?: number

  @IsOptional()
  @IsIn([0, 1, 2, 3])
  status?: number

  @IsOptional()
  @IsString()
  @MaxLength(255)
  note?: string
}
