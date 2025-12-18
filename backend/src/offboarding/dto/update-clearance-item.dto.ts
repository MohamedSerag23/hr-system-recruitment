import { IsEnum, IsOptional, IsString } from 'class-validator';
import { ApprovalStatus } from '../../recruitment/enums/approval-status.enum';

export class UpdateClearanceItemDto {
  @IsEnum(ApprovalStatus)
  status!: ApprovalStatus;

  @IsOptional()
  @IsString()
  remarks?: string;
}
