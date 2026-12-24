import { Expose, Transform, Type } from 'class-transformer';
import { ReviewStatus } from '../enums/review-status.enum.js';

export class ReviewResponseDto {
  @Expose() id: string;
  @Expose() productId: string;
  @Expose() rating: number;
  @Expose() comment: string;
  @Expose() status: ReviewStatus;
  @Expose() createdAt: Date;

  // Chỉ lấy tên, không để lộ email của người đánh giá
  @Expose()
  @Transform(({ obj }) => obj.user?.fullName ?? obj.authorName)
  authorName: string;
}

export class ProductReviewsResponseDto {
  @Expose() average: number; // điểm trung bình, 0 nếu chưa có đánh giá
  @Expose() total: number;

  @Expose()
  @Type(() => ReviewResponseDto)
  items: ReviewResponseDto[];
}
