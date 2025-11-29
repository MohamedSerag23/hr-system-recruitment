import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { OnboardingService } from './onboarding.service';
import { CreateOnboardingChecklistDto } from './dto/create-onboarding-checklist.dto';
import { StartOnboardingDto } from './dto/start-onboarding.dto';
import { UploadOnboardingDocumentDto } from './dto/upload-onboarding-document.dto';
import { OnboardingDocumentDto } from './dto/onboarding-document.dto';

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
}