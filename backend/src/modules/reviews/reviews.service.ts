import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { Repository } from 'typeorm';
import { Review } from '../../entities/review.entity.js';
import { OrderItem } from '../../entities/order-item.entity.js';
import { isDuplicateError } from '../../common/utils/db-error.util.js';
import { OrderStatus } from '../orders/enums/order-status.enum.js';
import { CreateReviewDto } from './dto/create-review.dto.js';
import {
  ProductReviewsResponseDto,
  ReviewResponseDto,
} from './dto/review.response.dto.js';
import { ReviewStatus } from './enums/review-status.enum.js';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review)
    private readonly reviewRepo: Repository<Review>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepo: Repository<OrderItem>,
  ) {}

  // Đánh giá đang hiện của một sản phẩm, kèm điểm trung bình
  async findByProduct(productId: string): Promise<ProductReviewsResponseDto> {
    const where = { productId, status: ReviewStatus.PUBLISHED };
    const [items, total] = await this.reviewRepo.findAndCount({
      where,
      relations: { user: true },
      order: { id: 'DESC' },
      take: 50,
    });
    // Để database tính trung bình trên TẤT CẢ đánh giá, không chỉ 50 dòng vừa lấy
    const average = (await this.reviewRepo.average('rating', where)) ?? 0;

    return plainToInstance(
      ProductReviewsResponseDto,
      { items, total, average: Math.round(Number(average) * 10) / 10 },
      { excludeExtraneousValues: true },
    );
  }

  async create(
    userId: string,
    dto: CreateReviewDto,
  ): Promise<ReviewResponseDto> {
    // Bước 1: Món hàng phải nằm trong đơn của chính khách này
    const item = await this.orderItemRepo.findOne({
      where: { id: dto.orderItemId, order: { userId } },
      relations: { order: true, productVariant: true },
    });
    if (!item) throw new NotFoundException('Không tìm thấy món hàng đã mua');

    // Bước 2: Đã nhận hàng mới được đánh giá
    if (item.order.status !== OrderStatus.DELIVERED) {
      throw new BadRequestException('Chỉ đánh giá được khi đơn đã giao');
    }
    if (!item.productVariant) {
      throw new BadRequestException('Sản phẩm này không còn tồn tại');
    }

    // Bước 3: Lưu. Đánh giá lần hai sẽ bị UNIQUE order_item_id chặn
    try {
      const review = await this.reviewRepo.save(
        this.reviewRepo.create({
          userId,
          productId: item.productVariant.productId,
          orderItemId: item.id,
          rating: dto.rating,
          comment: dto.comment?.trim() ?? '',
        }),
      );
      return this.getDetail(review.id);
    } catch (error) {
      if (isDuplicateError(error)) {
        throw new ConflictException('Bạn đã đánh giá món hàng này rồi');
      }
      throw error;
    }
  }

  // Admin: ẩn hoặc hiện lại
  async updateStatus(
    id: string,
    status: ReviewStatus,
  ): Promise<ReviewResponseDto> {
    const result = await this.reviewRepo.update({ id }, { status });
    if (!result.affected)
      throw new NotFoundException('Không tìm thấy đánh giá');
    return this.getDetail(id);
  }

  private async getDetail(id: string): Promise<ReviewResponseDto> {
    const review = await this.reviewRepo.findOneOrFail({
      where: { id },
      relations: { user: true },
    });
    return plainToInstance(ReviewResponseDto, review, {
      excludeExtraneousValues: true,
    });
  }
}
