import { IsDateString, IsMongoId, IsOptional, IsString } from 'class-validator';

// OFF-007 ƒ?? payload for revoking system and account access.
export class AccessRevocationDto {
  @IsMongoId()
  employeeId!: string;

  @IsDateString()
  terminationEffectiveDate!: Date;

  @IsOptional()
  @IsString()
  reasons?: string;
}
