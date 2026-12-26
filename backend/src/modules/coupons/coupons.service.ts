import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { plainToInstance } from 'class-transformer';
import { EntityManager, In, Not, Repository } from 'typeorm';
import { Coupon } from '../../entities/coupon.entity.js';
import { Order } from '../../entities/order.entity.js';
import { isDuplicateError } from '../../common/utils/db-error.util.js';
import { OrderStatus } from '../orders/enums/order-status.enum.js';
import { calculateDiscount } from './calculate-discount.js';
import { CheckCouponDto } from './dto/check-coupon.dto.js';
import {
  AvailableCouponResponseDto,
  CheckCouponResponseDto,
  CouponResponseDto,
} from './dto/coupon.response.dto.js';
import { CreateCouponDto } from './dto/create-coupon.dto.js';
import { DiscountType } from './enums/discount-type.enum.js';

const MAX_PERCENT = 90;

@Injectable()
export class CouponsService {
  constructor(
    @InjectRepository(Coupon)
    private readonly couponRepo: Repository<Coupon>,
  ) {}

  // ===== KHÁCH =====

  // Các mã đang bật, còn hạn, còn lượt và khách này chưa dùng
  async findAvailable(userId: string): Promise<AvailableCouponResponseDto[]> {
    const coupons = await this.couponRepo
      .createQueryBuilder('coupon')
      .where('coupon.isActive')
      .andWhere('(coupon.expiresAt IS NULL OR coupon.expiresAt > now())')
      .andWhere(
        '(coupon.usageLimit IS NULL OR coupon.usedCount < coupon.usageLimit)',
      )
      .orderBy('coupon.minSubtotal', 'ASC')
      .getMany();

    // Mỗi khách chỉ dùng một mã một lần, đơn đã hủy thì không tính
    const orders = await this.couponRepo.manager.find(Order, {
      select: { id: true, couponCode: true },
      where: {
        userId,
        couponCode: In(coupons.map((coupon) => coupon.code)),
        status: Not(OrderStatus.CANCELLED),
      },
    });
    const usedCodes = orders.map((order) => order.couponCode);

    return plainToInstance(
      AvailableCouponResponseDto,
      coupons.filter((coupon) => !usedCodes.includes(coupon.code)),
      { excludeExtraneousValues: true },
    );
  }

  // Xem trước số tiền giảm, chưa tính là đã dùng mã
  async check(
    userId: string,
    dto: CheckCouponDto,
  ): Promise<CheckCouponResponseDto> {
    const { code, discountAmount } = await this.validate(
      this.couponRepo.manager,
      userId,
      dto.code,
      dto.subtotal,
    );
    return { code, discountAmount };
  }

  // Dùng mã khi đặt hàng. manager là transaction của việc đặt hàng:
  // đặt hàng lỗi thì lượt dùng mã cũng được trả lại
  async use(
    manager: EntityManager,
    userId: string,
    code: string,
    subtotal: number,
  ): Promise<{ code: string; discountAmount: number }> {
    const coupon = await this.validate(manager, userId, code, subtotal);

    // Cộng lượt dùng bằng một câu UPDATE có điều kiện (giống trừ kho):
    // mã còn 1 lượt, hai người dùng cùng lúc thì chỉ một người được
    const result = await manager
      .createQueryBuilder()
      .update(Coupon)
      .set({ usedCount: () => 'used_count + 1' })
      .where('id = :id AND is_active', { id: coupon.id })
      .andWhere('(usage_limit IS NULL OR used_count < usage_limit)')
      .execute();
    if (result.affected === 0) {
      throw new ConflictException('Mã giảm giá vừa hết lượt dùng');
    }
    return coupon;
  }

  // Đơn bị hủy thì trả lại lượt dùng
  async giveBack(manager: EntityManager, code: string): Promise<void> {
    await manager
      .createQueryBuilder()
      .update(Coupon)
      .set({ usedCount: () => 'used_count - 1' })
      .where('code = :code AND used_count > 0', { code })
      .execute();
  }

  private async validate(
    manager: EntityManager,
    userId: string,
    rawCode: string,
    subtotal: number,
  ) {
    // Bước 1: tìm mã
    const code = rawCode.trim().toUpperCase();
    const coupon = await manager.findOne(Coupon, { where: { code } });
    if (!coupon) throw new NotFoundException('Mã giảm giá không tồn tại');

    // Bước 2: kiểm tra điều kiện và tính tiền
    const discountAmount = calculateDiscount(coupon, subtotal);

    // Bước 3: mỗi khách chỉ dùng một mã một lần, đơn đã hủy thì không tính
    const used = await manager.exists(Order, {
      where: { userId, couponCode: code, status: Not(OrderStatus.CANCELLED) },
    });
    if (used) throw new BadRequestException('Bạn đã dùng mã giảm giá này');

    return { id: coupon.id, code, discountAmount };
  }

  // ===== ADMIN =====

  async findAll(): Promise<CouponResponseDto[]> {
    const coupons = await this.couponRepo.find({ order: { id: 'DESC' } });
    return coupons.map((coupon) => this.toDto(coupon));
  }

  async create(dto: CreateCouponDto): Promise<CouponResponseDto> {
    const minSubtotal = dto.minSubtotal ?? 0;

    // Đơn phải luôn còn tiền để trả, vì đơn 0đ không chuyển khoản được
    if (
      dto.discountType === DiscountType.PERCENT &&
      dto.discountValue > MAX_PERCENT
    ) {
      throw new BadRequestException(`Chỉ được giảm tối đa ${MAX_PERCENT}%`);
    }
    if (
      dto.discountType === DiscountType.FIXED &&
      dto.discountValue >= minSubtotal
    ) {
      throw new BadRequestException('Đơn tối thiểu phải lớn hơn số tiền giảm');
    }

    try {
      const coupon = await this.couponRepo.save(
        this.couponRepo.create({
          code: dto.code.toUpperCase(),
          discountType: dto.discountType,
          discountValue: dto.discountValue,
          minSubtotal,
          usageLimit: dto.usageLimit ?? null,
          expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        }),
      );
      return this.toDto(coupon);
    } catch (error) {
      if (isDuplicateError(error)) {
        throw new ConflictException('Mã giảm giá đã tồn tại');
      }
      throw error;
    }
  }

  async setActive(id: string, isActive: boolean): Promise<CouponResponseDto> {
    const coupon = await this.couponRepo.findOne({ where: { id } });
    if (!coupon) throw new NotFoundException('Không tìm thấy mã giảm giá');

    // update chỉ ghi cột is_active. Dùng save() có thể đè used_count bằng số cũ
    await this.couponRepo.update({ id }, { isActive });
    coupon.isActive = isActive;
    return this.toDto(coupon);
  }

  private toDto(coupon: Coupon): CouponResponseDto {
    return plainToInstance(CouponResponseDto, coupon, {
      excludeExtraneousValues: true,
    });
  }
}
