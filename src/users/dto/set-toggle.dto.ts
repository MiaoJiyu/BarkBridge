import { IsBoolean, IsOptional } from 'class-validator'

/** 拒绝推送模式 / 紧急安全模式 开关，均要求二次确认。 */
export class SetToggleDto {
  @IsBoolean()
  enable: boolean

  /** 二次确认，防止误操作 */
  @IsOptional()
  confirmed?: boolean
}
