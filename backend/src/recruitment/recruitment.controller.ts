import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  Delete,
} from '@nestjs/common';
import { RecruitmentService } from './recruitment.service';
import { CreateJobTemplateDto } from './dto/create-job-template.dto';
import { CreateJobRequisitionDto } from './dto/create-job-requisition.dto';
import { ApplyToJobDto } from './dto/apply-to-job.dto';
import { UpdateApplicationStatusDto } from './dto/update-application-status.dto';
import { UpdateApplicationStageDto } from './dto/update-application-stage.dto';
import { ScheduleInterviewDto } from './dto/schedule-interview.dto';
import { RecordAssessmentDto } from './dto/record-assessment.dto';
import { CreateOfferDto } from './dto/create-offer.dto';
import { RespondOfferDto } from './dto/respond-offer.dto';
import { UpdateJobTemplateDto } from './dto/update-job-template.dto';
import { JobTemplateFiltersDto } from './dto/job-template-filters.dto';
import { JobRequisitionFiltersDto } from './dto/job-requisition-filters.dto';
import { UpdateJobRequisitionDto } from './dto/update-job-requisition.dto';
import { PublishJobRequisitionDto } from './dto/publish-job-requisition.dto';
import { CareersPageJobPreviewDto } from './dto/careers-page-job-preview.dto';
import { CandidateApplicationStatusDto } from './dto/candidate-application-status.dto';
import { ApplicationStatusHistoryDto } from './dto/application-status-history.dto';
import { SendRejectionNotificationDto } from './dto/send-rejection-notification.dto';
import { RejectionNotificationTemplateDto } from './dto/rejection-notification-template.dto';
import { RescheduleInterviewDto } from './dto/reschedule-interview.dto';
import { SubmitInterviewFeedbackDto } from './dto/submit-interview-feedback.dto';
import { TagReferralApplicationDto } from './dto/tag-referral-application.dto';
import { PositionAnalyticsDto } from './dto/position-analytics.dto';
import { RecruitmentOverviewAnalyticsDto } from './dto/recruitment-overview-analytics.dto';
import { CandidateConsentDto } from './dto/candidate-consent.dto';
import { UpdateOfferApprovalStatusDto } from './dto/update-offer-approval-status.dto';
import { SendOfferDto } from './dto/send-offer.dto';
import { UpdateRequisitionStatusDto } from './dto/update-requisition-status.dto';

// auth / permissions
import {
  JwtAuthGuard,
  RolesGuard,
  Permissions,
  Permission,
  Public,
} from '../auth';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('recruitment')
export class RecruitmentController {
  constructor(private readonly recruitmentService: RecruitmentService) {}

  // -------- Job templates --------
  // HR Manager: manage templates
  // HR Employee: view templates only

  @Permissions(Permission.MANAGE_JOB_TEMPLATES)
  @Post('job-templates')
  createTemplate(@Body() dto: CreateJobTemplateDto) {
    return this.recruitmentService.createJobTemplate(dto);
  }

  @Permissions(Permission.VIEW_RECRUITMENT)
  @Get('job-templates')
  listTemplates(@Query() filter: JobTemplateFiltersDto) {
    return this.recruitmentService.getJobTemplates(filter);
  }

  @Permissions(Permission.VIEW_RECRUITMENT)
  @Get('job-templates/:id')
  getTemplate(@Param('id') id: string) {
    return this.recruitmentService.getJobTemplateById(id);
  }

  @Permissions(Permission.MANAGE_JOB_TEMPLATES)
  @Patch('job-templates/:id')
  updateTemplate(@Param('id') id: string, @Body() dto: UpdateJobTemplateDto) {
    return this.recruitmentService.updateJobTemplate(id, dto);
  }

  @Permissions(Permission.MANAGE_JOB_TEMPLATES)
  @Delete('job-templates/:id')
  deleteTemplate(@Param('id') id: string) {
    return this.recruitmentService.deleteJobTemplate(id);
  }
  // -------- Job requisitions --------
  // HR Manager: create + approve/publish + delete
  // HR Employee: create + edit drafts they created (enforced later) + view list/preview

  @Permissions(Permission.CREATE_JOB_REQUISITION)
  @Post('job-requisitions')
  createRequisition(@Body() dto: CreateJobRequisitionDto) {
    return this.recruitmentService.createJobRequisition(dto);
  }

  @Public()
  @Get('public/job-requisitions')
  getPublishedJobRequisitions() {
    return this.recruitmentService.getPublishedJobRequisitions();
  }

  @Public()
  @Get('public/job-requisitions/:id')
  getPublishedJobRequisitionById(@Param('id') id: string) {
    return this.recruitmentService.getPublishedJobRequisitionById(id);
  }

  @Permissions(Permission.VIEW_RECRUITMENT)
  @Get('job-requisitions')
  listRequisitions(@Query() filter: JobRequisitionFiltersDto) {
    return this.recruitmentService.getJobRequisitions(filter);
  }

  @Permissions(Permission.VIEW_RECRUITMENT)
  @Get('job-requisitions/:id')
  getRequisition(@Param('id') id: string) {
    return this.recruitmentService.getJobRequisitionById(id);
  }

  @Permissions(Permission.APPROVE_REQUISITION)
  @Patch('job-requisitions/:id/status')
  updateRequisitionStatus(
    @Param('id') id: string,
    @Body() dto: UpdateRequisitionStatusDto,
  ) {
    return this.recruitmentService.updateJobRequisitionStatus(id, dto);
  }

  @Permissions(Permission.VIEW_RECRUITMENT)
  @Get('job-requisitions/:id/preview')
  previewRequisition(
    @Param('id') id: string,
  ): Promise<CareersPageJobPreviewDto> {
    return this.recruitmentService.previewJobRequisition(id);
  }

  // For now: allow creators to update. Later enforce "draft + createdBy" in service
  @Permissions(Permission.CREATE_JOB_REQUISITION, Permission.EDIT_OWN_REQUISITION)
  @Patch('job-requisitions/:id')
  updateRequisition(
    @Param('id') id: string,
    @Body() dto: UpdateJobRequisitionDto,
  ) {
    return this.recruitmentService.updateJobRequisition(id, dto);
  }

  @Permissions(Permission.APPROVE_REQUISITION)
  @Patch('job-requisitions/:id/publish')
  publishRequisition(
    @Param('id') id: string,
    @Body() dto: PublishJobRequisitionDto,
  ) {
    return this.recruitmentService.publishJobRequisition(id, dto);
  }

  @Permissions(Permission.APPROVE_REQUISITION)
  @Delete('job-requisitions/:id')
  deleteRequisition(@Param('id') id: string) {
    return this.recruitmentService.deleteJobRequisition(id);
  }

  // -------- Applications --------

  // Public: external candidate can apply without login
  @Public()
  @Post('applications')
  applyToJob(@Body() dto: ApplyToJobDto) {
    return this.recruitmentService.applyToJob(dto);
  }

  // Public: consent is captured as part of application flow
  @Public()
  @Post('candidates/:candidateId/consent')
  recordCandidateConsent(
    @Param('candidateId') candidateId: string,
    @Body() dto: CandidateConsentDto,
  ) {
    return this.recruitmentService.recordCandidateConsent({
      ...dto,
      candidateId,
    });
  }

  @Permissions(Permission.MANAGE_RECRUITMENT)
  @Patch('applications/:id/status')
  updateApplicationStatus(
    @Param('id') id: string,
    @Body() dto: UpdateApplicationStatusDto,
  ) {
    return this.recruitmentService.updateApplicationStatus(id, dto);
  }

  @Permissions(Permission.MANAGE_RECRUITMENT)
  @Patch('applications/:id/stage')
  updateApplicationStage(
    @Param('id') id: string,
    @Body() dto: UpdateApplicationStageDto,
  ) {
    return this.recruitmentService.updateApplicationStage(id, dto);
  }

  @Permissions(Permission.MANAGE_RECRUITMENT)
  @Patch('applications/:id/tag-referral')
  tagReferral(
    @Param('id') id: string,
    @Body() dto: TagReferralApplicationDto,
  ) {
    return this.recruitmentService.tagApplicationAsReferral({
      ...dto,
      applicationId: id,
    });
  }

  @Permissions(Permission.MANAGE_RECRUITMENT)
  @Post('applications/:id/reject')
  rejectApplication(
    @Param('id') id: string,
    @Body() dto: SendRejectionNotificationDto,
  ) {
    return this.recruitmentService.rejectApplication(id, dto);
  }

  @Permissions(Permission.MANAGE_RECRUITMENT)
  @Get('applications/:id/stage-history')
  getStageHistory(@Param('id') id: string) {
    return this.recruitmentService.getApplicationStageHistory(id);
  }

  @Permissions(Permission.MANAGE_RECRUITMENT, Permission.VIEW_APPLICATIONS)
  @Get('applications/:id')
  getApplication(@Param('id') id: string) {
    return this.recruitmentService.getApplicationById(id);
  }

  @Permissions(Permission.VIEW_APPLICATIONS)
  @Get('applications/:id/interviews')
  getApplicationInterviews(@Param('id') id: string) {
    return this.recruitmentService.getInterviewsByApplicationId(id);
  }

  @Public()
  @Get('public/applications/:id/offer')
  getPublicApplicationOffer(@Param('id') id: string) {
    return this.recruitmentService.getOfferByApplicationId(id);
  }

  @Permissions(Permission.MANAGE_RECRUITMENT, Permission.VIEW_APPLICATIONS)
  @Get('applications/:id/offer')
  getApplicationOffer(@Param('id') id: string) {
    return this.recruitmentService.getOfferByApplicationId(id);
  }

  @Public()
  @Get('public/applications/:id/interviews')
  getPublicApplicationInterviews(@Param('id') id: string) {
    return this.recruitmentService.getInterviewsByApplicationId(id);
  }

  @Permissions(Permission.MANAGE_RECRUITMENT, Permission.VIEW_APPLICATIONS)
  @Patch('applications/:id')
  updateApplication(
    @Param('id') id: string,
    @Body() dto: { status?: string; currentStage?: string },
  ) {
    return this.recruitmentService.updateApplication(id, dto);
  }

  @Permissions(Permission.MANAGE_RECRUITMENT, Permission.VIEW_APPLICATIONS)
  @Get('applications')
  listApplications(@Query('requisitionId') requisitionId?: string) {
    return this.recruitmentService.getApplications({ requisitionId });
  }

  @Permissions(Permission.MANAGE_RECRUITMENT, Permission.VIEW_APPLICATIONS)
  @Get('candidates/:candidateId/applications')
  getCandidateApplications(
    @Param('candidateId') candidateId: string,
  ): Promise<CandidateApplicationStatusDto[]> {
    return this.recruitmentService.getCandidateApplicationsWithStatus(candidateId);
  }

  @Public()
  @Get('public/candidates/:candidateId/applications')
  getPublicCandidateApplications(@Param('candidateId') candidateId: string) {
    return this.recruitmentService.getPublicCandidateApplications(candidateId);
  }

  @Permissions(Permission.MANAGE_RECRUITMENT, Permission.VIEW_APPLICATIONS)
  @Get('applications/:id/status-timeline')
  getApplicationStatusTimeline(
    @Param('id') id: string,
  ): Promise<ApplicationStatusHistoryDto[]> {
    return this.recruitmentService.getApplicationStatusTimeline(id);
  }

  @Permissions(Permission.MANAGE_RECRUITMENT)
  @Get('communication-templates/rejection')
  getRejectionTemplates(): Promise<RejectionNotificationTemplateDto[]> {
    return this.recruitmentService.getRejectionNotificationTemplates();
  }

  // -------- Analytics --------

  @Permissions(Permission.MANAGE_RECRUITMENT)
  @Get('analytics/overview')
  getRecruitmentOverview(): Promise<RecruitmentOverviewAnalyticsDto> {
    return this.recruitmentService.getRecruitmentOverviewAnalytics();
  }

  @Permissions(Permission.MANAGE_RECRUITMENT)
  @Get('analytics/positions/:jobRequisitionId')
  getPositionAnalytics(
    @Param('jobRequisitionId') jobRequisitionId: string,
  ): Promise<PositionAnalyticsDto> {
    return this.recruitmentService.getPositionAnalytics(jobRequisitionId);
  }

  // -------- Interviews --------

  @Permissions(Permission.VIEW_APPLICATIONS)
  @Post('interviews')
  scheduleInterview(@Body() dto: ScheduleInterviewDto) {
    return this.recruitmentService.scheduleInterview(dto);
  }

  @Permissions(Permission.VIEW_APPLICATIONS)
  @Patch('interviews/:id/reschedule')
  rescheduleInterview(
    @Param('id') id: string,
    @Body() dto: RescheduleInterviewDto,
  ) {
    return this.recruitmentService.rescheduleInterview(id, dto);
  }

  @Permissions(Permission.VIEW_APPLICATIONS)
  @Post('interviews/:id/feedback')
  submitInterviewFeedback(
    @Param('id') interviewId: string,
    @Body() dto: SubmitInterviewFeedbackDto,
  ) {
    return this.recruitmentService.submitInterviewFeedback({
      ...dto,
      interviewId,
    });
  }

  @Permissions(Permission.VIEW_APPLICATIONS)
  @Post('interviews/:id/assessment')
  recordAssessment(
    @Param('id') interviewId: string,
    @Body() dto: RecordAssessmentDto,
  ) {
    return this.recruitmentService.recordAssessment({ ...dto, interviewId });
  }

  @Permissions(Permission.VIEW_APPLICATIONS)
  @Get('interviews/:id/feedback')
  getInterviewFeedback(@Param('id') interviewId: string) {
    return this.recruitmentService.getInterviewFeedback(interviewId);
  }

  // -------- Offers --------

  @Permissions(Permission.MANAGE_RECRUITMENT)
  @Post('offers')
  createOffer(@Body() dto: CreateOfferDto) {
    return this.recruitmentService.createOffer(dto);
  }

  @Permissions(Permission.MANAGE_RECRUITMENT)
  @Patch('offers/:id/approval')
  updateOfferApproval(
    @Param('id') id: string,
    @Body() dto: UpdateOfferApprovalStatusDto,
  ) {
    return this.recruitmentService.updateOfferApprovalStatus({
      ...dto,
      offerId: id,
    });
  }

  @Permissions(Permission.MANAGE_RECRUITMENT)
  @Post('offers/:id/send')
  sendOffer(@Param('id') id: string, @Body() dto: SendOfferDto) {
    return this.recruitmentService.sendOfferToCandidate({
      ...dto,
      offerId: id,
    });
  }

  // Public: candidate clicks link and responds without logging in
  @Public()
  @Post('offers/:id/respond')
  respondToOffer(@Param('id') id: string, @Body() dto: RespondOfferDto) {
    return this.recruitmentService.respondToOffer(id, dto);
  }
}
