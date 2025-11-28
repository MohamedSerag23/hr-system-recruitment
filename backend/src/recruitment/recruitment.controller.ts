import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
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

@Controller('recruitment')
export class RecruitmentController {
  constructor(private readonly recruitmentService: RecruitmentService) {}

  // Job templates
  @Post('job-templates')
  createTemplate(@Body() dto: CreateJobTemplateDto) {
    return this.recruitmentService.createJobTemplate(dto);
  }

  @Get('job-templates')
  listTemplates(@Query() filter: JobTemplateFiltersDto) {
    return this.recruitmentService.getJobTemplates(filter);
  }

  @Get('job-templates/:id')
  getTemplate(@Param('id') id: string) {
    return this.recruitmentService.getJobTemplateById(id);
  }

  @Patch('job-templates/:id')
  updateTemplate(@Param('id') id: string, @Body() dto: UpdateJobTemplateDto) {
    return this.recruitmentService.updateJobTemplate(id, dto);
  }

  // Job requisitions
  @Post('job-requisitions')
  createRequisition(@Body() dto: CreateJobRequisitionDto) {
    return this.recruitmentService.createJobRequisition(dto);
  }

  @Get('job-requisitions')
  listRequisitions(@Query() filter: JobRequisitionFiltersDto) {
    return this.recruitmentService.getJobRequisitions(filter);
  }

  @Get('job-requisitions/:id')
  getRequisition(@Param('id') id: string) {
    return this.recruitmentService.getJobRequisitionById(id);
  }

  @Get('job-requisitions/:id/preview')
  previewRequisition(
    @Param('id') id: string,
  ): Promise<CareersPageJobPreviewDto> {
    return this.recruitmentService.previewJobRequisition(id);
  }

  @Patch('job-requisitions/:id')
  updateRequisition(
    @Param('id') id: string,
    @Body() dto: UpdateJobRequisitionDto,
  ) {
    return this.recruitmentService.updateJobRequisition(id, dto);
  }

  @Patch('job-requisitions/:id/publish')
  publishRequisition(
    @Param('id') id: string,
    @Body() dto: PublishJobRequisitionDto,
  ) {
    return this.recruitmentService.publishJobRequisition(id, dto);
  }

  // Applications
  @Post('applications')
  applyToJob(@Body() dto: ApplyToJobDto) {
    return this.recruitmentService.applyToJob(dto);
  }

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

  @Patch('applications/:id/status')
  updateApplicationStatus(
    @Param('id') id: string,
    @Body() dto: UpdateApplicationStatusDto,
  ) {
    return this.recruitmentService.updateApplicationStatus(id, dto);
  }

  @Patch('applications/:id/stage')
  updateApplicationStage(
    @Param('id') id: string,
    @Body() dto: UpdateApplicationStageDto,
  ) {
    return this.recruitmentService.updateApplicationStage(id, dto);
  }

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

  @Post('applications/:id/reject')
  rejectApplication(
    @Param('id') id: string,
    @Body() dto: SendRejectionNotificationDto,
  ) {
    return this.recruitmentService.rejectApplication(id, dto);
  }

  @Get('applications/:id/stage-history')
  getStageHistory(@Param('id') id: string) {
    return this.recruitmentService.getApplicationStageHistory(id);
  }

  @Get('applications/:id')
  getApplication(@Param('id') id: string) {
    return this.recruitmentService.getApplication(id);
  }

  @Get('candidates/:candidateId/applications')
  getCandidateApplications(
    @Param('candidateId') candidateId: string,
  ): Promise<CandidateApplicationStatusDto[]> {
    return this.recruitmentService.getCandidateApplicationsWithStatus(
      candidateId,
    );
  }

  @Get('applications/:id/status-timeline')
  getApplicationStatusTimeline(
    @Param('id') id: string,
  ): Promise<ApplicationStatusHistoryDto[]> {
    return this.recruitmentService.getApplicationStatusTimeline(id);
  }

  @Get('communication-templates/rejection')
  getRejectionTemplates(): Promise<RejectionNotificationTemplateDto[]> {
    return this.recruitmentService.getRejectionNotificationTemplates();
  }

  // Analytics
  @Get('analytics/overview')
  getRecruitmentOverview(): Promise<RecruitmentOverviewAnalyticsDto> {
    return this.recruitmentService.getRecruitmentOverviewAnalytics();
  }

  @Get('analytics/positions/:jobRequisitionId')
  getPositionAnalytics(
    @Param('jobRequisitionId') jobRequisitionId: string,
  ): Promise<PositionAnalyticsDto> {
    return this.recruitmentService.getPositionAnalytics(jobRequisitionId);
  }

  // Interviews
  @Post('interviews')
  scheduleInterview(@Body() dto: ScheduleInterviewDto) {
    return this.recruitmentService.scheduleInterview(dto);
  }

  @Patch('interviews/:id/reschedule')
  rescheduleInterview(
    @Param('id') id: string,
    @Body() dto: RescheduleInterviewDto,
  ) {
    return this.recruitmentService.rescheduleInterview(id, dto);
  }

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

  @Post('interviews/:id/assessment')
  recordAssessment(
    @Param('id') interviewId: string,
    @Body() dto: RecordAssessmentDto,
  ) {
    return this.recruitmentService.recordAssessment({ ...dto, interviewId });
  }

  // Offers
  @Post('offers')
  createOffer(@Body() dto: CreateOfferDto) {
    return this.recruitmentService.createOffer(dto);
  }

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

  @Post('offers/:id/send')
  sendOffer(@Param('id') id: string, @Body() dto: SendOfferDto) {
    return this.recruitmentService.sendOfferToCandidate({
      ...dto,
      offerId: id,
    });
  }

  @Post('offers/:id/respond')
  respondToOffer(@Param('id') id: string, @Body() dto: RespondOfferDto) {
    return this.recruitmentService.respondToOffer(id, dto);
  }
}