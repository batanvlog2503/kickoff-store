import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { decimalTransformer } from '../common/transformers/decimal.transformer.js';
import type { DesignLookDto } from '../modules/custom-designs/dto/design.response.dto.js';
import type { Order } from './order.entity.js';
import type { ProductVariant } from './product-variant.entity.js';

@Index('idx_order_items_order', ['orderId'])
@Check('chk_order_item_quantity', 'quantity > 0')
@Entity('order_items')
export class OrderItem {
  // Khóa chính tự tăng (bigint nên kiểu string)
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  // Dòng này thuộc đơn nào
  @Column({ name: 'order_id', type: 'bigint' })
  orderId: string;

  // CASCADE: xóa đơn thì các dòng của đơn bị xóa theo
  @ManyToOne('Order', 'items', { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'order_id' })
  order: Order;

  // Variant gốc đã mua, chỉ để tham chiếu. Có thể NULL nếu variant đã bị xóa
  @Column({
    name: 'product_variant_id',
    type: 'bigint',
    nullable: true,
  })
  productVariantId: string | null;

  // SET NULL: xóa variant thì đơn cũ vẫn giữ snapshot bên dưới
  @ManyToOne('ProductVariant', { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'product_variant_id' })
  productVariant: ProductVariant | null;

  // ---- snapshot: sao chép thông tin lúc đặt, sau này sửa giá/tên/xóa variant
  // thì đơn cũ vẫn giữ nguyên, không đọc lại từ product_variants ----
  // Tên sản phẩm lúc mua
  @Column({ name: 'product_name', type: 'varchar', length: 200 })
  productName: string;

  // Mã SKU của variant lúc mua
  @Column({ type: 'varchar', length: 100, nullable: true })
  sku: string | null;

  // Size áo lúc mua (S, M, L...)
  @Column({ type: 'varchar', length: 20, nullable: true })
  size: string | null;

  // Phiên bản áo lúc mua (ví dụ player/fan)
  @Column({ name: 'version_type', type: 'varchar', length: 30, nullable: true })
  versionType: string | null;

  // Tên in lên lưng áo; NULL nếu không in (khác cart_items dùng '' thay NULL)
  @Column({ name: 'custom_name', type: 'varchar', length: 20, nullable: true })
  customName: string | null;

  // Số in lên lưng áo; NULL nếu không in
  @Column({ name: 'custom_number', type: 'varchar', length: 3, nullable: true })
  customNumber: string | null;

  // Bản sao thiết kế riêng lúc mua, NULL nếu là áo thường.
  // Khách sửa hay xóa thiết kế sau đó thì đơn vẫn in đúng mẫu đã đặt
  @Column({ type: 'jsonb', nullable: true })
  design: DesignLookDto | null;

  // Giá một cái tại thời điểm đặt (DECIMAL, dùng transformer vì PostgreSQL trả string)
  @Column({
    name: 'unit_price',
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: decimalTransformer,
  })
  unitPrice: number; // giá snapshot tại thời điểm đặt 1 cái

  // Số lượng mua
  @Column({ type: 'int' })
  quantity: number;

  // Thành tiền của dòng = unitPrice * quantity. Tổng các dòng là orders.subtotal
  @Column({
    name: 'line_total',
    type: 'decimal',
    precision: 12,
    scale: 2,
    transformer: decimalTransformer,
  })
  lineTotal: number;
}
