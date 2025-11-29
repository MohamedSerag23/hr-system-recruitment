import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { InitiateTerminationReviewDto } from './dto/initiate-termination-review.dto';
import { TerminationReviewDetailDto } from './dto/termination-review-detail.dto';
import { TerminationReviewSummaryDto } from './dto/termination-review-summary.dto';
import { OffboardingService } from './offboarding.service';

@Controller('offboarding')
export class OffboardingController {
  constructor(private readonly offboardingService: OffboardingService) {}

  // OFF-001 – initiate termination review with effective date + reason.
  @Post('termination-reviews')
  initiateTerminationReview(
    @Body() dto: InitiateTerminationReviewDto,
  ): Promise<TerminationReviewDetailDto> {
    return this.offboardingService.initiateTerminationReview(dto);
  }

  @Get('termination-reviews/:id')
  getTerminationReviewById(
    @Param('id') id: string,
  ): Promise<TerminationReviewDetailDto> {
    return this.offboardingService.getTerminationReviewById(id);
  }

  @Get('termination-reviews')
  listPendingTerminationReviews(
    @Query('status') status?: string,
  ): Promise<TerminationReviewSummaryDto[]> {
    return this.offboardingService.listPendingTerminationReviews(status);
  }
}