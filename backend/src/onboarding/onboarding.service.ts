import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CreateOnboardingChecklistDto } from './dto/create-onboarding-checklist.dto';
import { StartOnboardingDto } from './dto/start-onboarding.dto';
import { UploadOnboardingDocumentDto } from './dto/upload-onboarding-document.dto';
import { OnboardingTaskDto } from './dto/onboarding-task.dto';
import { OnboardingTrackerDto } from './dto/onboarding-tracker.dto';
import { Onboarding, OnboardingDocument } from '../recruitment/models/onboarding.schema';
import { Document, DocumentDocument } from '../recruitment/models/document.schema';
import { OnboardingTaskStatus } from '../recruitment/enums/onboarding-task-status.enum';
import { DocumentType } from '../recruitment/enums/document-type.enum';

@Injectable()
export class OnboardingService {
  constructor(
    @InjectModel(Onboarding.name)
    private readonly onboardingModel: Model<OnboardingDocument>,
    @InjectModel(Document.name)
    private readonly documentModel: Model<DocumentDocument>,
  ) {}

  async createOnboardingChecklist(
    dto: CreateOnboardingChecklistDto,
  ): Promise<CreateOnboardingChecklistDto> {
    // TODO[SCHEMA]: ONB-001 requires persisting checklist templates; returning DTO until schema is available.
    return dto;
  }

  async startOnboardingForAcceptedOffer(
    payload: StartOnboardingDto,
  ): Promise<Onboarding> {
    if (!payload.candidateId) {
      throw new BadRequestException('candidateId is required to start onboarding');
    }

    const defaultTasks = [
      {
        name: 'Upload signed contract',
        department: 'HR',
        status: OnboardingTaskStatus.PENDING,
        deadline: payload.startDate,
        notes: 'Contract review and storage',
      },
      {
        name: 'Complete onboarding forms',
        department: 'HR',
        status: OnboardingTaskStatus.PENDING,
        notes: 'Personal details, tax forms, banking where applicable',
      },
    ];

    // TODO[SCHEMA]: Start date, department, and job template linkage are not stored on Onboarding schema.
    const onboarding = await this.onboardingModel.create({
      employeeId: new Types.ObjectId(payload.candidateId),
      tasks: defaultTasks,
      completed: false,
    });

    for (const task of onboarding.tasks || []) {
      await this.notifyOnboardingTaskAssigned(task, payload.candidateId);
    }

    return onboarding;
  }

  async uploadOnboardingDocument(
    dto: UploadOnboardingDocumentDto,
  ): Promise<Document> {
    const documentTypeValues = Object.values(DocumentType);
    const providedType = documentTypeValues.includes(dto.documentType as DocumentType)
      ? (dto.documentType as DocumentType)
      : DocumentType.CONTRACT;

    const createdDoc = await this.documentModel.create({
      ownerId: new Types.ObjectId(dto.candidateId),
      type: providedType,
      filePath: dto.fileUrl,
      uploadedAt: new Date(),
    });

    // TODO[INTEGRATION]: Link uploaded document to onboarding instance/tasks when schema supports it.
    // Requirement: ONB-002, ONB-004.

    return createdDoc;
  }

  async getOnboardingTrackerForCandidate(
    candidateId: string,
  ): Promise<OnboardingTrackerDto> {
    const onboarding = await this.onboardingModel
      .findOne({ employeeId: new Types.ObjectId(candidateId) })
      .lean<Onboarding & { _id: Types.ObjectId }>();

    if (!onboarding) {
      throw new NotFoundException('Onboarding instance not found for candidate');
    }

    return this.mapToTrackerDto(onboarding, candidateId);
  }

  async getOnboardingTrackerById(
    onboardingId: string,
  ): Promise<OnboardingTrackerDto> {
    const onboarding = await this.onboardingModel
      .findById(onboardingId)
      .lean<Onboarding & { _id: Types.ObjectId }>();
    if (!onboarding) {
      throw new NotFoundException('Onboarding instance not found');
    }

    return this.mapToTrackerDto(onboarding, onboarding.employeeId?.toString?.());
  }

  async completeOnboardingTask(
    onboardingId: string,
    taskId: string,
    actorId: string,
  ): Promise<any> {
    const onboarding = await this.onboardingModel.findById(onboardingId);
    if (!onboarding) {
      throw new NotFoundException('Onboarding instance not found');
    }

    const taskIndex = onboarding.tasks.findIndex((task: any) => {
      const idMatch = task._id?.toString?.() === taskId;
      const fallbackMatch = `${onboarding._id}-${onboarding.tasks.indexOf(task)}` === taskId;
      return idMatch || fallbackMatch;
    });

    if (taskIndex === -1) {
      throw new NotFoundException('Onboarding task not found');
    }

    onboarding.tasks[taskIndex].status = OnboardingTaskStatus.COMPLETED;
    onboarding.tasks[taskIndex].completedAt = new Date();
    onboarding.markModified('tasks');
    const saved = await onboarding.save();

    // TODO[INTEGRATION]: Notify responsible party and candidate of task completion.
    // Requirement: ONB-004, ONB-005.
    void actorId;

    return saved.tasks[taskIndex];
  }

  private mapToTrackerDto(
    onboarding: Onboarding & { _id: Types.ObjectId | string },
    candidateId?: string,
  ): OnboardingTrackerDto {
    const tasks: OnboardingTaskDto[] = (onboarding.tasks || []).map(
      (task: any, index: number) => ({
        id: task._id?.toString?.() ?? `${onboarding._id}-${index}`,
        title: task.name,
        description: task.notes,
        status: task.status,
        dueDate: task.deadline,
        completedAt: task.completedAt,
        responsiblePartyId: task.department,
      }),
    );

    return {
      onboardingId: onboarding._id.toString(),
      candidateId: candidateId ?? onboarding.employeeId?.toString?.(),
      tasks,
    };
  }

  private async notifyOnboardingTaskAssigned(
    task: any,
    responsiblePartyId: string,
  ): Promise<void> {
    // TODO[INTEGRATION]: Call Notifications module (N) to send a task assignment notification.
    // Requirement: ONB-005, BR-12.
    // Include task title, due date, onboardingId, and candidateId.
    void task;
    void responsiblePartyId;
  }

  private async notifyOnboardingTaskReminder(task: any): Promise<void> {
    // TODO[INTEGRATION]: Call Notifications module (N) to send reminder for pending onboarding task.
    // Could be scheduled by a separate scheduler/cron job, out of scope here.
    void task;
  }
}