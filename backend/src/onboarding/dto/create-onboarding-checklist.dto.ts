import {
  IsArray,
  IsMongoId,
  IsOptional,
  IsString,
  ValidateNested,
  IsNumber,
} from 'class-validator';
import { Type } from 'class-transformer';

class ChecklistTaskDto {
  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsNumber()
  dueRelativeDays?: number;
}

export class CreateOnboardingChecklistDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsMongoId()
  departmentId?: string;

  @IsOptional()
  @IsMongoId()
  jobTemplateId?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChecklistTaskDto)
  tasks: ChecklistTaskDto[] = [];

  // TODO[SCHEMA]: ONB-001 requires persisting reusable checklist templates. Current schema lacks a dedicated checklist entity.
}
