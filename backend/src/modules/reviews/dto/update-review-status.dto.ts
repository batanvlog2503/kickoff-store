import { IsEnum } from 'class-validator';
import { ReviewStatus } from '../enums/review-status.enum.js';

export class UpdateReviewStatusDto {
  @IsEnum(ReviewStatus)
  status: ReviewStatus;
}
