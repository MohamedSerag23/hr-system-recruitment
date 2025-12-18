import { IsIn, IsMongoId, IsObject, IsOptional } from 'class-validator';

export class ProvisioningRequestDto {
  @IsMongoId()
  onboardingId!: string;

  @IsIn(['IT', 'FACILITIES', 'ACCESS'])
  taskType!: 'IT' | 'FACILITIES' | 'ACCESS';

  @IsOptional()
  @IsObject()
  details?: any;

  // TODO[SCHEMA]: Provisioning metadata (e.g., equipment specs, systems list) is not explicitly modeled; capturing transient details only.
}
