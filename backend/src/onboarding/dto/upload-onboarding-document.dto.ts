export class UploadOnboardingDocumentDto {
  candidateId!: string;
  onboardingId?: string;
  documentType!: string;
  fileUrl!: string;
  storageReference?: string;
}