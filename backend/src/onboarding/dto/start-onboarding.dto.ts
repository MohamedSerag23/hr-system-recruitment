import { IsDate, IsMongoId, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class StartOnboardingDto {
  @IsMongoId()
  candidateId!: string;

  @IsMongoId()
  @IsOptional()
  applicationId?: string;

  @IsMongoId()
  @IsOptional()
  offerId?: string;

  @IsMongoId()
  @IsOptional()
  employeeProfileId?: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  startDate?: Date;
}
