import { IsMongoId, IsOptional } from 'class-validator';

export class ApplyToJobDto {
  @IsMongoId()
  candidateId: string;

  @IsMongoId()
  requisitionId: string;

  @IsMongoId()
  @IsOptional()
  
  assignedHr?: string;

  @IsMongoId()
  @IsOptional()
  resumeDocumentId?: string;
}