import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { OnboardingService } from './onboarding.service';
import { CreateOnboardingChecklistDto } from './dto/create-onboarding-checklist.dto';
import { StartOnboardingDto } from './dto/start-onboarding.dto';
import { UploadOnboardingDocumentDto } from './dto/upload-onboarding-document.dto';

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
  async uploadDocument(
    @Param('onboardingId') onboardingId: string,
    @Body() dto: UploadOnboardingDocumentDto,
  ) {
    return this.onboardingService.uploadOnboardingDocument({
      ...dto,
      onboardingId,
    });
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