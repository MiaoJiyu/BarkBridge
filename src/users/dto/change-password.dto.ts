import { IsString, IsNotEmpty, MinLength, MaxLength } from 'class-validator'

export class ChangePasswordDto {
  @IsString()
  @IsNotEmpty()
  oldPassword: string

  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  @MaxLength(64)
  newPassword: string

  @IsString()
  @IsNotEmpty()
  confirmPassword: string
}
