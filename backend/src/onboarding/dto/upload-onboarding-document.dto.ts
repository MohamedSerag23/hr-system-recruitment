import {
  IsDate,
  IsMongoId,
  IsOptional,
  IsString,
  IsUrl,
} from 'class-validator';
import { Type } from 'class-transformer';

export class UploadOnboardingDocumentDto {
  @IsMongoId()
  candidateId!: string;

  @IsMongoId()
  @IsOptional()
  onboardingId?: string;

  @IsString()
  documentType!: string;

  @IsUrl()
  fileUrl!: string;

  @IsOptional()
  @IsString()
  storageReference?: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  uploadedAt?: Date;

  @IsOptional()
  @IsString()
  notes?: string;

  // TODO[SCHEMA]: ONB-007 requires detailed document metadata (type, uploadedAt, notes),
  // but current Document/Onboarding schemas may not expose all of these fields. Using API-level
  // DTO to capture intent without altering schemas per instructions.
}
