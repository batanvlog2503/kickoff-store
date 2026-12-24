import { Expose } from 'class-transformer';
import { DesignPattern } from '../enums/design-pattern.enum.js';

// Phần cần để vẽ lại áo. Đơn hàng lưu một bản sao của phần này
export class DesignLookDto {
  @Expose() pattern: DesignPattern;
  @Expose() bodyColor: string;
  @Expose() accentColor: string;
  @Expose() sleeveColor: string;
}

export class DesignResponseDto extends DesignLookDto {
  @Expose() id: string;
  @Expose() designName: string;
  @Expose() customName: string;
  @Expose() customNumber: string;
}
