import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model, Types } from 'mongoose';
import { TerminationInitiation } from '../recruitment/enums/termination-initiation.enum';
import { TerminationStatus } from '../recruitment/enums/termination-status.enum';
import {
  TerminationRequest,
  TerminationRequestDocument,
} from '../recruitment/models/termination-request.schema';
import { InitiateTerminationReviewDto } from './dto/initiate-termination-review.dto';
import { TerminationReviewDetailDto } from './dto/termination-review-detail.dto';
import { TerminationReviewSummaryDto } from './dto/termination-review-summary.dto';

interface TerminationMetadata {
  requestedById?: string;
  performanceRecordId?: string;
  reasonCode?: string;
}

@Injectable()
export class OffboardingService {
  constructor(
    @InjectModel(TerminationRequest.name)
    private readonly terminationRequestModel: Model<TerminationRequestDocument>,
  ) {}

  private parseMetadata(raw?: string): TerminationMetadata {
    if (!raw) {
      return {};
    }
    try {
      const parsed = JSON.parse(raw);
      return {
        requestedById: parsed.requestedById,
        performanceRecordId: parsed.performanceRecordId,
        reasonCode: parsed.reasonCode,
      };
    } catch (err) {
      // TODO[SCHEMA]: OFF-001 lacks dedicated fields for requestedBy/performance context; using hrComments to store metadata.
      return {};
    }
  }

  private buildMetadata(dto: InitiateTerminationReviewDto): string {
    return JSON.stringify({
      requestedById: dto.requestedById,
      performanceRecordId: dto.performanceRecordId,
      reasonCode: dto.reasonCode,
    });
  }

  private mapToDetailDto(
    request: TerminationRequestDocument,
    metadata?: TerminationMetadata,
  ): TerminationReviewDetailDto {
    const meta = metadata ?? this.parseMetadata((request as any).hrComments);
    return {
      id: request._id?.toString?.() ?? '',
      employeeId: request.employeeId?.toString?.() ?? '',
      requestedById: meta?.requestedById,
      effectiveDate: request.terminationDate,
      reasonCode: meta?.reasonCode,
      reasonDescription: request.reason,
      status: request.status,
      performanceRecordId: meta?.performanceRecordId,
      createdAt: (request as any).createdAt,
      updatedAt: (request as any).updatedAt,
    };
  }

  private mapToSummaryDto(request: TerminationRequestDocument): TerminationReviewSummaryDto {
    const meta = this.parseMetadata((request as any).hrComments);
    return {
      id: request._id?.toString?.() ?? '',
      employeeId: request.employeeId?.toString?.() ?? '',
      effectiveDate: request.terminationDate,
      reasonDescription: request.reason,
      status: request.status,
      requestedById: meta.requestedById,
    };
  }

  // TODO[INTEGRATION]: Offboarding Approval Workflow
  // - Future steps will approve/reject termination reviews.
  // - Approved reviews will trigger access revocation, payroll adjustments, and exit tasks.

  private async validatePerformanceContext(performanceRecordId?: string): Promise<void> {
    if (!performanceRecordId) {
      return;
    }
    // TODO[INTEGRATION]: OFF-001 – verify performance record/warning in Performance Management (PM) module.
  }

  async initiateTerminationReview(
    dto: InitiateTerminationReviewDto,
  ): Promise<TerminationReviewDetailDto> {
    await this.validatePerformanceContext(dto.performanceRecordId);

    const metadata = this.buildMetadata(dto);

    const created = await this.terminationRequestModel.create({
      employeeId: new Types.ObjectId(dto.employeeId),
      initiator: dto.initiator ?? TerminationInitiation.HR,
      reason: dto.reasonDescription,
      // TODO[SCHEMA]: OFF-001 would benefit from explicit reasonCode/performance linkage fields.
      hrComments: metadata,
      status: TerminationStatus.PENDING,
      terminationDate: dto.effectiveDate,
      contractId: new Types.ObjectId(dto.contractId),
    });

    return this.mapToDetailDto(created, this.parseMetadata(metadata));
  }

  async getTerminationReviewById(id: string): Promise<TerminationReviewDetailDto> {
    const review = await this.terminationRequestModel.findById(id);
    if (!review) {
      throw new NotFoundException('Termination review not found');
    }
    return this.mapToDetailDto(review);
  }

  async listPendingTerminationReviews(
    status?: string,
  ): Promise<TerminationReviewSummaryDto[]> {
    const filter: FilterQuery<TerminationRequest> = {};
    const statusValue = Object.values(TerminationStatus).includes(
      status as TerminationStatus,
    )
      ? (status as TerminationStatus)
      : TerminationStatus.PENDING;
    filter.status = statusValue;

    const reviews = await this.terminationRequestModel
      .find(filter)
      .sort({ createdAt: -1 });

    return reviews.map((review) => this.mapToSummaryDto(review));
  }
}