import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { DesignPattern } from '../enums/design-pattern.enum.js';

const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const COLOR_MESSAGE = 'Màu phải có dạng #rrggbb';

// Dùng cho cả tạo mới và sửa, vì form luôn gửi đủ các trường
export class SaveDesignDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  designName: string;

  @IsEnum(DesignPattern)
  pattern: DesignPattern;

  // Kiểm tra chặt: màu được đưa thẳng vào hình vẽ trên trang của admin
  @Matches(HEX_COLOR, { message: COLOR_MESSAGE })
  bodyColor: string;

  @Matches(HEX_COLOR, { message: COLOR_MESSAGE })
  accentColor: string;

  @Matches(HEX_COLOR, { message: COLOR_MESSAGE })
  sleeveColor: string;

  @IsOptional()
  @Matches(/^[\p{L} .'-]{0,20}$/u, {
    message: 'Tên in chỉ gồm chữ cái và khoảng trắng, tối đa 20 ký tự',
  })
  customName?: string;

  @IsOptional()
  @Matches(/^\d{0,3}$/, { message: 'Số in chỉ gồm tối đa 3 chữ số' })
  customNumber?: string;
}
