import { IsArray, IsDateString, IsEnum, IsMongoId, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApplicationStage } from '../enums/application-stage.enum';
import { InterviewMethod } from '../enums/interview-method.enum';

export class ScheduleInterviewDto {
  @IsMongoId()
  applicationId: string;

  @IsEnum(ApplicationStage)
  stage: ApplicationStage;

  @IsDateString()
  @IsOptional()
  scheduledDate?: Date;

  @IsEnum(InterviewMethod)
  @IsOptional()
  method?: InterviewMethod;

  @IsArray()
  @IsOptional()
  panel?: string[];

  @IsString()
  @IsOptional()
  calendarEventId?: string;

  @IsString()
  @IsOptional()
  videoLink?: string;
}