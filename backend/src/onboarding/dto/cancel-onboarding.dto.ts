import { IsMongoId, IsOptional, IsString } from 'class-validator';

export class CancelOnboardingDto {
  @IsMongoId()
  onboardingId!: string;

  @IsOptional()
  @IsString()
  reason?: string;

  // TODO[SCHEMA]: ONB-013 requires explicit cancellation/no-show flags and reasons on onboarding records; current schema lacks these fields.
}
