import { IsIn, IsInt, IsNumber, IsOptional, IsString } from 'class-validator';

// Dữ liệu SePay gửi tới. Chỉ khai báo những field mình dùng
export class SepayWebhookDto {
  @IsInt()
  id: number; // ID giao dịch bên SePay

  @IsIn(['in', 'out'])
  transferType: 'in' | 'out'; // tiền vào hay tiền ra

  @IsNumber()
  transferAmount: number;

  @IsString()
  content: string; // nội dung chuyển khoản

  @IsOptional()
  @IsString()
  accountNumber?: string;

  @IsOptional()
  @IsString()
  gateway?: string; // tên ngân hàng

  @IsOptional()
  @IsString()
  transactionDate?: string;

  @IsOptional()
  @IsString()
  referenceCode?: string;
}
