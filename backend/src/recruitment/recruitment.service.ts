import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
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
import { UpdateJobRequisitionDto } from './dto/update-job-requisition.dto';
import { JobTemplateFiltersDto } from './dto/job-template-filters.dto';
import { JobRequisitionFiltersDto } from './dto/job-requisition-filters.dto';
import { CareersPageJobPreviewDto } from './dto/careers-page-job-preview.dto';
import { PublishJobRequisitionDto } from './dto/publish-job-requisition.dto';
import { JobTemplate, JobTemplateDocument } from './models/job-template.schema';
import {
  JobRequisition,
  JobRequisitionDocument,
} from './models/job-requisition.schema';
import { Application, ApplicationDocument } from './models/application.schema';
import {
  ApplicationStatusHistory,
  ApplicationStatusHistoryDocument,
} from './models/application-history.schema';
import { Interview, InterviewDocument } from './models/interview.schema';
import {
  AssessmentResult,
  AssessmentResultDocument,
} from './models/assessment-result.schema';
import { Offer, OfferDocument } from './models/offer.schema';
import { ApplicationStatus } from './enums/application-status.enum';
import { ApplicationStage } from './enums/application-stage.enum';
import { InterviewStatus } from './enums/interview-status.enum';
import { OfferFinalStatus } from './enums/offer-final-status.enum';
import { OfferResponseStatus } from './enums/offer-response-status.enum';
import { RequisitionPublishStatus } from './dto/update-requisition-status.dto';

@Injectable()
export class RecruitmentService {
  constructor(
    @InjectModel(JobTemplate.name)
    private readonly jobTemplateModel: Model<JobTemplateDocument>,
    @InjectModel(JobRequisition.name)
    private readonly jobRequisitionModel: Model<JobRequisitionDocument>,
    @InjectModel(Application.name)
    private readonly applicationModel: Model<ApplicationDocument>,
    @InjectModel(ApplicationStatusHistory.name)
    private readonly applicationHistoryModel: Model<ApplicationStatusHistoryDocument>,
    @InjectModel(Interview.name)
    private readonly interviewModel: Model<InterviewDocument>,
    @InjectModel(AssessmentResult.name)
    private readonly assessmentResultModel: Model<AssessmentResultDocument>,
    @InjectModel(Offer.name)
    private readonly offerModel: Model<OfferDocument>,
  ) {}

  /**
   * Job Templates
  */
  async createJobTemplate(dto: CreateJobTemplateDto): Promise<JobTemplate> {
    // TODO[INTEGRATION]: Validate department against Organizational Structure service before creating template.
    // Requirement: REC-003, BR-2
    // Depends on: Organization Structure module (departments/positions/locations).
    return this.jobTemplateModel.create(dto);
  }

  async getJobTemplates(filter?: JobTemplateFiltersDto): Promise<JobTemplate[]> {
    const query: FilterQuery<JobTemplateDocument> = {};
    if (filter?.department) {
      query.department = filter.department;
    }
    if (filter?.title) {
      query.title = { $regex: filter.title, $options: 'i' } as any;
    }

    return this.jobTemplateModel.find(query).lean();
  }

  async getJobTemplateById(id: string): Promise<JobTemplate> {
    const template = await this.jobTemplateModel.findById(id).lean();
    if (!template) {
      throw new NotFoundException('Job template not found');
    }
    return template;
  }

  async updateJobTemplate(
    id: string,
    dto: UpdateJobTemplateDto,
  ): Promise<JobTemplate> {
    const template = await this.jobTemplateModel.findByIdAndUpdate(id, dto, {
      new: true,
      runValidators: true,
    });

    if (!template) {
      throw new NotFoundException('Job template not found');
    }

    return template;
  }

  /**
   * Job Requisitions
   */
  async createJobRequisition(
    dto: CreateJobRequisitionDto,
  ): Promise<JobRequisition> {
    const existing = await this.jobRequisitionModel
      .findOne({ requisitionId: dto.requisitionId })
      .lean();
    if (existing) {
      throw new BadRequestException('Requisition ID already exists');
    }

    const template = dto.templateId
      ? await this.jobTemplateModel.findById(dto.templateId)
      : null;

    if (dto.templateId && !template) {
      throw new NotFoundException('Job template not found');
    }

    if (!dto.location) {
      throw new BadRequestException('Job requisition requires a location');
    }

    // TODO[SCHEMA]: JobRequisition schema currently lacks title/department/qualification/skill fields required by BR-2.
    // Requirement: REC-003, BR-2

    // TODO[INTEGRATION]: Validate department against Organizational Structure service.
    // Requirement: REC-003, BR-2
    // Depends on: Organization Structure module (departments, positions, locations, pay grades).

    return this.jobRequisitionModel.create({
      requisitionId: dto.requisitionId,
      templateId: template?._id,
      openings: dto.openings,
      location: dto.location,
      hiringManagerId: new Types.ObjectId(dto.hiringManagerId),
      publishStatus: RequisitionPublishStatus.DRAFT,
      postingDate: dto.postingDate,
      expiryDate: dto.expiryDate,
    });
  }

  async getJobRequisitions(
    filter?: JobRequisitionFiltersDto,
  ): Promise<JobRequisition[]> {
    const query: FilterQuery<JobRequisitionDocument> = {};
    if (filter?.publishStatus) {
      query.publishStatus = filter.publishStatus;
    }
    if (filter?.location) {
      query.location = filter.location;
    }
    if (filter?.hiringManagerId) {
      query.hiringManagerId = new Types.ObjectId(filter.hiringManagerId);
    }

    return this.jobRequisitionModel.find(query).lean();
  }

  async getJobRequisitionById(id: string): Promise<JobRequisition> {
    const requisition = await this.jobRequisitionModel.findById(id).lean();
    if (!requisition) {
      throw new NotFoundException('Job requisition not found');
    }
    return requisition;
  }

  async previewJobRequisition(id: string): Promise<CareersPageJobPreviewDto> {
    const requisition = await this.jobRequisitionModel.findById(id).lean();
    if (!requisition) {
      throw new NotFoundException('Job requisition not found');
    }

    const template = requisition.templateId
      ? await this.jobTemplateModel.findById(requisition.templateId).lean()
      : null;

    // TODO[SCHEMA]: Requirement REC-023 references employer-brand content fields that are not present in JobRequisition schema. Using existing fields only.

    return {
      requisitionId: requisition.requisitionId,
      title: template?.title,
      department: template?.department,
      location: requisition.location,
      openings: requisition.openings,
      qualifications: template?.qualifications,
      skills: template?.skills,
      description: template?.description,
      postingDate: requisition.postingDate,
      expiryDate: requisition.expiryDate,
      publishStatus: requisition.publishStatus as RequisitionPublishStatus,
    };
  }

  async updateJobRequisition(
    id: string,
    dto: UpdateJobRequisitionDto,
  ): Promise<JobRequisition> {
    const requisition = await this.jobRequisitionModel.findById(id);
    if (!requisition) {
      throw new NotFoundException('Job requisition not found');
    }

    if (requisition.publishStatus !== RequisitionPublishStatus.DRAFT) {
      throw new BadRequestException(
        'Only draft requisitions can be updated before publishing',
      );
    }

    const template = dto.templateId
      ? await this.jobTemplateModel.findById(dto.templateId)
      : null;
    if (dto.templateId && !template) {
      throw new NotFoundException('Job template not found');
    }

    const location = dto.location ?? requisition.location;
    const openings = dto.openings ?? requisition.openings;

    if (!location || !openings) {
      throw new BadRequestException(
        'Job requisition must maintain required job details (location, openings)',
      );
    }

    // TODO[SCHEMA]: JobRequisition schema currently lacks title/department/qualification/skill fields required by BR-2.
    // Requirement: REC-003, BR-2

    requisition.templateId = template?._id ?? requisition.templateId;
    requisition.openings = openings;
    requisition.location = location;
    requisition.hiringManagerId =
      dto.hiringManagerId !== undefined
        ? new Types.ObjectId(dto.hiringManagerId)
        : requisition.hiringManagerId;
    requisition.postingDate = dto.postingDate ?? requisition.postingDate;
    requisition.expiryDate = dto.expiryDate ?? requisition.expiryDate;

    return requisition.save();
  }

  async publishJobRequisition(
    id: string,
    dto?: PublishJobRequisitionDto,
  ): Promise<JobRequisition> {
    const requisition = await this.jobRequisitionModel.findById(id);
    if (!requisition) {
      throw new NotFoundException('Job requisition not found');
    }

    // TODO[SCHEMA]: Requirement REC-023 / BR-6 assumes an "approved" state for requisitions, but schema does not explicitly enforce it.
    if (requisition.publishStatus !== RequisitionPublishStatus.DRAFT) {
      throw new BadRequestException('Only draft requisitions can be published');
    }

    requisition.publishStatus = RequisitionPublishStatus.PUBLISHED;
    requisition.postingDate = dto?.postingDate ?? requisition.postingDate ?? new Date();
    requisition.expiryDate = dto?.expiryDate ?? requisition.expiryDate;

    // TODO[INTEGRATION]: Push published job requisition to external careers page / CMS.
    // Requirement: REC-023, BR-6
    // Depends on: External careers portal integration to receive job details.

    // TODO[INTEGRATION]: Push published job requisition to internal careers site or employee portal.
    // Requirement: REC-023, BR-6
    // Depends on: Internal careers experience for employees.

    return requisition.save();
  }

  /**
   * Applications
   */
  async applyToJob(dto: ApplyToJobDto): Promise<Application> {
    const requisition = await this.jobRequisitionModel
      .findById(dto.requisitionId)
      .lean();
    if (!requisition) {
      throw new NotFoundException('Job requisition not found');
    }

    if (requisition.publishStatus !== RequisitionPublishStatus.PUBLISHED) {
      // TODO[SCHEMA]: REC-007 / BR-12 ideally enforces apply-only-on-published requisitions; schema only provides publishStatus string.
      throw new BadRequestException('Job requisition is not open for applications');
    }

    // TODO[INTEGRATION]: Validate candidate existence against Candidate/Employee Profile subsystem.
    // Requirement: REC-007, BR-12
    // Depends on: Candidate profile service to confirm applicant identity and details.

    const candidateObjectId = new Types.ObjectId(dto.candidateId);
    const requisitionObjectId = new Types.ObjectId(dto.requisitionId);

    const duplicateApplication = await this.applicationModel
      .findOne({ candidateId: candidateObjectId, requisitionId: requisitionObjectId })
      .lean();
    if (duplicateApplication) {
      throw new ConflictException('Application already exists for this candidate and requisition');
    }

    // TODO[SCHEMA]: BR-12 requires associating resume/CV with applications, but Application schema has no resume field.
    // Ignoring dto.resumeDocumentId for persistence until schema support exists.

    const application = await this.applicationModel.create({
      candidateId: candidateObjectId,
      requisitionId: requisitionObjectId,
      assignedHr: dto.assignedHr ? new Types.ObjectId(dto.assignedHr) : undefined,
      currentStage: ApplicationStage.SCREENING,
      status: ApplicationStatus.SUBMITTED,
    });

    await this.applicationHistoryModel.create({
      applicationId: application._id,
      oldStage: undefined,
      newStage: ApplicationStage.SCREENING,
      oldStatus: undefined,
      newStatus: ApplicationStatus.SUBMITTED,
      changedBy: candidateObjectId,
    });

    // TODO[INTEGRATION]: Expose talent pool search/filter capabilities over applications and candidates.
    // Requirement: REC-007, BR-12.

    return application;
  }

  async updateApplicationStatus(
    id: string,
    dto: UpdateApplicationStatusDto,
  ): Promise<Application> {
    const application = await this.applicationModel.findById(id);
    if (!application) {
      throw new NotFoundException('Application not found');
    }

    if (!dto.currentStage && !dto.status) {
      throw new BadRequestException(
        'currentStage or status must be provided to update application',
      );
    }

    const historyEntry: Partial<ApplicationStatusHistory> = {
      applicationId: application._id,
      oldStage: application.currentStage,
      newStage: dto.currentStage ?? application.currentStage,
      oldStatus: application.status,
      newStatus: dto.status ?? application.status,
      changedBy: new Types.ObjectId(dto.changedBy),
    };

    if (dto.currentStage) application.currentStage = dto.currentStage;
    if (dto.status) application.status = dto.status;

    await this.applicationHistoryModel.create(historyEntry);
    return application.save();
  }

  async updateApplicationStage(
    id: string,
    dto: UpdateApplicationStageDto,
  ): Promise<Application> {
    const application = await this.applicationModel.findById(id);
    if (!application) {
      throw new NotFoundException('Application not found');
    }

    // TODO[INTEGRATION]: Requirement stages (Screening → Shortlisting → Interview → Offer → Hired)
    // mapped to existing ApplicationStage enum values: screening, department_interview,
    // hr_interview, offer.
    const allowedStages = Object.values(ApplicationStage);
    if (!allowedStages.includes(dto.stage)) {
      throw new BadRequestException('Invalid application stage');
    }

    const historyEntry: Partial<ApplicationStatusHistory> = {
      applicationId: application._id,
      oldStage: application.currentStage,
      newStage: dto.stage,
      oldStatus: application.status,
      newStatus: application.status,
      changedBy: new Types.ObjectId(dto.changedBy),
    };

    application.currentStage = dto.stage;

    await this.applicationHistoryModel.create(historyEntry);
    const updated = await application.save();

    // TODO[SCHEMA]: Application progress percentage is not stored in schema; cannot persist progress value.
    return updated;
  }

  async getApplicationStageHistory(id: string): Promise<ApplicationStatusHistory[]> {
    const application = await this.applicationModel.findById(id).lean();
    if (!application) {
      throw new NotFoundException('Application not found');
    }

    return this.applicationHistoryModel
      .find({ applicationId: new Types.ObjectId(id) })
      .sort({ createdAt: -1 })
      .lean();
  }

  async getApplication(id: string): Promise<Application> {
    const application = await this.applicationModel.findById(id).lean();
    if (!application) {
      throw new NotFoundException('Application not found');
    }
    return application;
  }

  /**
   * Interviews and assessments
   */
  async scheduleInterview(dto: ScheduleInterviewDto): Promise<Interview> {
    const application = await this.applicationModel.findById(dto.applicationId);
    if (!application) {
      throw new NotFoundException('Application not found');
    }

    const interview = await this.interviewModel.create({
      applicationId: new Types.ObjectId(dto.applicationId),
      stage: dto.stage,
      scheduledDate: dto.scheduledDate,
      method: dto.method,
      panel: dto.panel?.map((member) => new Types.ObjectId(member)),
      calendarEventId: dto.calendarEventId,
      videoLink: dto.videoLink,
      status: InterviewStatus.SCHEDULED,
    });

    if (dto.stage && dto.stage !== application.currentStage) {
      await this.updateApplicationStatus(application.id, {
        changedBy:
          application.assignedHr?.toString() || application.candidateId.toString(),
        currentStage: dto.stage,
      });
    }

    return interview;
  }

  async recordAssessment(dto: RecordAssessmentDto): Promise<AssessmentResult> {
    const interview = await this.interviewModel.findById(dto.interviewId);
    if (!interview) {
      throw new NotFoundException('Interview not found');
    }

    const assessment = await this.assessmentResultModel.create({
      interviewId: new Types.ObjectId(dto.interviewId),
      interviewerId: new Types.ObjectId(dto.interviewerId),
      score: dto.score,
      comments: dto.comments,
    });

    interview.feedbackId = assessment._id as unknown as Types.ObjectId;
    interview.status = InterviewStatus.COMPLETED;
    await interview.save();

    return assessment;
  }

  /**
   * Offers
   */
  async createOffer(dto: CreateOfferDto): Promise<Offer> {
    const application = await this.applicationModel.findById(dto.applicationId);
    if (!application) {
      throw new NotFoundException('Application not found');
    }

    const offer = await this.offerModel.create({
      applicationId: new Types.ObjectId(dto.applicationId),
      candidateId: new Types.ObjectId(dto.candidateId),
      hrEmployeeId: dto.hrEmployeeId
        ? new Types.ObjectId(dto.hrEmployeeId)
        : undefined,
      grossSalary: dto.grossSalary,
      signingBonus: dto.signingBonus,
      benefits: dto.benefits,
      conditions: dto.conditions,
      insurances: dto.insurances,
      content: dto.content,
      role: dto.role,
      deadline: dto.deadline,
      approvers: dto.approvers?.map((approver) => ({
        ...approver,
        employeeId: new Types.ObjectId(approver.employeeId),
        status: approver.status ?? undefined,
      })),
    });

    // Move application to offer stage
    if (application.currentStage !== ApplicationStage.OFFER) {
      await this.updateApplicationStatus(application.id, {
        changedBy:
          dto.hrEmployeeId ||
          application.assignedHr?.toString() ||
          dto.candidateId,
        currentStage: ApplicationStage.OFFER,
        status: ApplicationStatus.OFFER,
      });
    }

    return offer;
  }

  async respondToOffer(id: string, dto: RespondOfferDto): Promise<Offer> {
    const offer = await this.offerModel.findById(id);
    if (!offer) {
      throw new NotFoundException('Offer not found');
    }

    offer.applicantResponse = dto.applicantResponse;
    if (dto.finalStatus) {
      offer.finalStatus = dto.finalStatus;
    }

    if (dto.applicantResponse === OfferResponseStatus.ACCEPTED) {
      offer.finalStatus = OfferFinalStatus.APPROVED;
      // TODO[INTEGRATION]: Trigger onboarding workflow once offer is accepted.
      // Requirement: REC-029 / ONB-001, ONB-002
      // Depends on: Onboarding module to receive candidate and contract info.
    }

    if (dto.applicantResponse === OfferResponseStatus.REJECTED) {
      offer.finalStatus = OfferFinalStatus.REJECTED;
    }

    return offer.save();
  }
}