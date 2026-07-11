import {
  IsString,
  IsNotEmpty,
  MinLength,
  MaxLength,
  IsIn,
} from 'class-validator'

export class RegisterDto {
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

  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  @MaxLength(64)
  confirmPassword: string
}
