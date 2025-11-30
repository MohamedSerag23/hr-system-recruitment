import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { AccessRevocationDto } from './dto/access-revocation.dto';
import { ClearanceChecklistTemplateDto } from './dto/clearance-checklist-template.dto';
import { ClearanceInstanceDto } from './dto/clearance-instance.dto';
import { ExitSettlementNotificationDto } from './dto/exit-settlement-notification.dto';
import { ExitSettlementPreviewDto } from './dto/exit-settlement-preview.dto';
import { CreateResignationRequestDto } from './dto/create-resignation-request.dto';
import { InitiateTerminationReviewDto } from './dto/initiate-termination-review.dto';
import { ResignationRequestListItemDto } from './dto/resignation-request-list-item.dto';
import { ResignationRequestStatusDto } from './dto/resignation-request-status.dto';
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

  // OFF-018 – allow employees to submit resignation requests with reasoning.
  @Post('resignations')
  createResignation(
    @Body() dto: CreateResignationRequestDto,
  ): Promise<ResignationRequestStatusDto> {
    return this.offboardingService.createResignationRequest(dto);
  }

  // OFF-019 – view a single resignation request status.
  @Get('resignations/:id')
  getResignationById(
    @Param('id') id: string,
  ): Promise<ResignationRequestStatusDto> {
    return this.offboardingService.getResignationRequestById(id);
  }

  // OFF-019 – list all resignation requests for an employee.
  @Get('employees/:employeeId/resignations')
  getEmployeeResignations(
    @Param('employeeId') employeeId: string,
  ): Promise<ResignationRequestListItemDto[]> {
    return this.offboardingService.getEmployeeResignationRequests(employeeId);
  }

  // OFF-006 – define a reusable clearance checklist template (in-memory placeholder).
  @Post('clearance-templates')
  createClearanceChecklistTemplate(
    @Body() dto: ClearanceChecklistTemplateDto,
  ): ClearanceChecklistTemplateDto {
    return this.offboardingService.createClearanceChecklistTemplate(dto);
  }

  // OFF-006 + OFF-010 – instantiate clearance workflow for a termination.
  @Post('termination/:terminationId/clearance')
  instantiateClearance(
    @Param('terminationId') terminationId: string,
    @Body('employeeId') employeeId: string,
  ): Promise<ClearanceInstanceDto> {
    return this.offboardingService.instantiateClearanceForTermination(
      terminationId,
      employeeId,
    );
  }

  // OFF-010 – fetch clearance for employee.
  @Get('clearance/employee/:employeeId')
  getClearanceByEmployee(
    @Param('employeeId') employeeId: string,
  ): Promise<ClearanceInstanceDto | null> {
    return this.offboardingService.getClearanceInstanceByEmployee(employeeId);
  }

  // OFF-010 – fetch clearance by instance id.
  @Get('clearance/:id')
  getClearanceById(
    @Param('id') id: string,
  ): Promise<ClearanceInstanceDto> {
    return this.offboardingService.getClearanceInstanceById(id);
  }

  // OFF-010 – update clearance item status and remarks.
  @Patch('clearance/:instanceId/items/:itemId')
  updateClearanceItem(
    @Param('instanceId') instanceId: string,
    @Param('itemId') itemId: string,
    @Body('status') status: string,
    @Body('remarks') remarks?: string,
  ): Promise<ClearanceInstanceDto> {
    return this.offboardingService.updateClearanceItemStatus(
      instanceId,
      itemId,
      status,
      remarks,
    );
  }

  // OFF-007 – manual access revocation trigger.
  @Post('access-revocation')
  revokeAccess(@Body() dto: AccessRevocationDto): Promise<void> {
    return this.offboardingService.revokeSystemAccess(
      dto.employeeId,
      dto.terminationEffectiveDate,
      dto.reasons,
    );
  }

  // OFF-013 – preview exit settlement payload before notifying Payroll.
  @Get('settlements/:employeeId/preview')
  getExitSettlementPreview(
    @Param('employeeId') employeeId: string,
  ): Promise<ExitSettlementPreviewDto> {
    return this.offboardingService.buildExitSettlementPreview(employeeId);
  }

  // OFF-013 – trigger Payroll notification for exit settlement and benefits termination.
  @Post('settlements/:employeeId/notify-payroll')
  notifyPayrollForSettlement(
    @Param('employeeId') employeeId: string,
  ): Promise<ExitSettlementNotificationDto> {
    return this.offboardingService.sendExitSettlementNotification(employeeId);
  }

}