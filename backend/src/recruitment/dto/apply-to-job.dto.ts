import { IsMongoId, IsOptional } from 'class-validator';

export class ApplyToJobDto {
  @IsMongoId()
  candidateId: string;

  @IsMongoId()
  requisitionId: string;

  @IsMongoId()
  @IsOptional()
  assignedHr?: string;

  // TODO[SCHEMA]: BR-12 expects storing a resume/CV reference per application, but the Application
  // schema currently has no dedicated resume field. This DTO captures the document id for future
  // integration without persisting it until schema support exists.
  @IsMongoId()
  @IsOptional()
  resumeDocumentId?: string;
}