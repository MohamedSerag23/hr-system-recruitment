import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { OnboardingService } from './onboarding.service';
import { CreateOnboardingChecklistDto } from './dto/create-onboarding-checklist.dto';
import { StartOnboardingDto } from './dto/start-onboarding.dto';
import { UploadOnboardingDocumentDto } from './dto/upload-onboarding-document.dto';
import { OnboardingDocumentDto } from './dto/onboarding-document.dto';
import { ProvisioningRequestDto } from './dto/provisioning-request.dto';
import { ProvisioningTaskDto } from './dto/provisioning-task.dto';
import { CancelOnboardingDto } from './dto/cancel-onboarding.dto';

@Controller('onboarding')
export class OnboardingController {
  constructor(private readonly onboardingService: OnboardingService) {}

  @Post('checklists')
  // ONB-001 – checklist configuration
  async createChecklist(@Body() dto: CreateOnboardingChecklistDto) {
    return this.onboardingService.createOnboardingChecklist(dto);
  }

  @Post('start')
  // ONB-002 – uses signed contract (from Recruitment) when starting onboarding
  async startOnboarding(@Body() dto: StartOnboardingDto) {
    return this.onboardingService.startOnboardingForAcceptedOffer(dto);
  }

  @Post(':onboardingId/documents')
  // ONB-007, BR-7 – document upload for compliance prior to first working day.
  async uploadDocument(
    @Param('onboardingId') onboardingId: string,
    @Body() dto: UploadOnboardingDocumentDto,
  ): Promise<OnboardingDocumentDto> {
    return this.onboardingService.uploadOnboardingDocument({
      ...dto,
      onboardingId,
    });
  }

  @Get(':onboardingId/documents')
  async getOnboardingDocuments(
    @Param('onboardingId') onboardingId: string,
  ): Promise<OnboardingDocumentDto[]> {
    return this.onboardingService.getOnboardingDocuments(onboardingId);
  }

  @Get('candidates/:candidateId/documents')
  async getCandidateDocuments(
    @Param('candidateId') candidateId: string,
  ): Promise<OnboardingDocumentDto[]> {
    return this.onboardingService.getCandidateDocuments(candidateId);
  }

  @Patch('documents/:documentId/verify')
  // BR-7 – HR verification hook for uploaded documents.
  async verifyDocument(
    @Param('documentId') documentId: string,
    @Body('hrUserId') hrUserId: string,
  ): Promise<OnboardingDocumentDto> {
    return this.onboardingService.verifyOnboardingDocument(documentId, hrUserId);
  }

  @Get('candidates/:candidateId/tracker')
  // ONB-004 – new hire onboarding tracker
  async getTrackerForCandidate(@Param('candidateId') candidateId: string) {
    return this.onboardingService.getOnboardingTrackerForCandidate(candidateId);
  }

  @Get(':onboardingId/tracker')
  async getTrackerById(@Param('onboardingId') onboardingId: string) {
    return this.onboardingService.getOnboardingTrackerById(onboardingId);
  }

  @Patch(':onboardingId/tasks/:taskId/complete')
  async completeTask(
    @Param('onboardingId') onboardingId: string,
    @Param('taskId') taskId: string,
    @Body('actorId') actorId: string,
  ) {
    return this.onboardingService.completeOnboardingTask(
      onboardingId,
      taskId,
      actorId,
    );
  }

  @Post(':onboardingId/provisioning')
  // ONB-009/ONB-012 – manual trigger for provisioning tasks.
  async createProvisioning(
    @Param('onboardingId') onboardingId: string,
    @Body() dto: ProvisioningRequestDto,
  ): Promise<ProvisioningTaskDto[]> {
    const tasks = await this.onboardingService.createProvisioningTasks(onboardingId);
    if (dto.taskType === 'IT') {
      await this.onboardingService.provisionAccounts(onboardingId);
    }
    if (dto.taskType === 'FACILITIES' || dto.taskType === 'ACCESS') {
      await this.onboardingService.reserveResources(onboardingId);
    }
    return tasks;
  }

  @Post(':onboardingId/provision-accounts')
  // ONB-009 – trigger IT provisioning
  async provisionAccounts(@Param('onboardingId') onboardingId: string): Promise<void> {
    await this.onboardingService.provisionAccounts(onboardingId);
  }

  @Post(':onboardingId/reserve-resources')
  // ONB-012 – trigger facilities provisioning
  async reserveResources(@Param('onboardingId') onboardingId: string): Promise<void> {
    await this.onboardingService.reserveResources(onboardingId);
  }

  @Post(':onboardingId/payroll/initiate')
  // ONB-018 – manual trigger for payroll initiation integration
  async triggerPayroll(@Param('onboardingId') onboardingId: string): Promise<void> {
    await this.onboardingService.triggerPayrollInitiation(onboardingId);
  }

  @Post(':onboardingId/payroll/signing-bonus')
  // ONB-019 – manual trigger for signing bonus processing
  async triggerSigningBonus(
    @Param('onboardingId') onboardingId: string,
  ): Promise<void> {
    await this.onboardingService.triggerSigningBonusProcessing(onboardingId);
  }

  @Post(':onboardingId/schedule-access-revocation')
  // ONB-013 – schedule access revocation at exit
  async scheduleAccessRevocation(@Param('onboardingId') onboardingId: string): Promise<void> {
    await this.onboardingService.scheduleAccessRevocation(onboardingId);
  }

  @Patch(':onboardingId/cancel')
  // ONB-013 – cancel onboarding for no-show scenarios
  async cancelOnboarding(
    @Param('onboardingId') onboardingId: string,
    @Body() dto: CancelOnboardingDto,
  ) {
    return this.onboardingService.cancelOnboarding(onboardingId, dto.reason);
  }
}