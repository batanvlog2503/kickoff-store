import { Expose, Type } from 'class-transformer';
import { MediaAssetResponseDto } from '../../media-assets/dto/media-asset.response.dto.js';
import { DesignResponseDto } from '../../custom-designs/dto/design.response.dto.js';
import { CartItemIssue } from '../enums/cart-item-issue.enum.js';

export class CartVariantDto {
  // lấy variant của product
  @Expose() id: string;
  @Expose() sku: string;
  @Expose() versionType: string;
  @Expose() size: string;
  @Expose() color: string | null;
  @Expose() sleeveType: string;
}

export class CartProductDto {
  // lấy product
  @Expose() id: string;
  @Expose() name: string;
  @Expose() slug: string;
  @Expose() productType: string;
}

export class CartItemResponseDto {
  // ccarrt Item
  @Expose() id: string;
  @Expose() quantity: number;
  @Expose() customName: string | null;
  @Expose() customNumber: string | null;
  // giá hiện tịa
  @Expose() unitPrice: number;

  // giá ban đầu
  @Expose() compareAtPrice: number | null;

  // thành tiền
  @Expose() lineTotal: number;
  // số lượng stokc trong variants
  @Expose() availableStock: number;
  @Expose() issue: CartItemIssue | null;

  @Expose()
  @Type(() => CartVariantDto)
  variant: CartVariantDto;

  @Expose()
  @Type(() => CartProductDto)
  product: CartProductDto;

  // Thiết kế riêng, null nếu là áo thường
  @Expose()
  @Type(() => DesignResponseDto)
  design: DesignResponseDto | null;

  @Expose()
  @Type(() => MediaAssetResponseDto)
  image: MediaAssetResponseDto | null;
}

export class CartResponseDto {
  @Expose() id: string;

  @Expose()
  @Type(() => CartItemResponseDto)
  items: CartItemResponseDto[];

  @Expose() totalQuantity: number; // tổng số lượng các dòng mua được
  @Expose() subtotal: number; // tổng tiền các dòng mua được
  // hasIssues để check xem để khi thanh toán và hiện barrner như giỏ hàng có sản phẩm không còn sản phẩm
  @Expose() hasIssues: boolean; // có dòng không mua được hay không
}
