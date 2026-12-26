import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

// Một khoản tiền vào tài khoản
export interface IBankTransfer {
  reference: string; // mã giao dịch của ngân hàng, dùng để không ghi trùng
  amount: number;
  content: string; // nội dung chuyển khoản
}

// Những trường mình dùng trong câu trả lời của SePay
interface ISepayTransaction {
  id: string;
  reference_number: string | null;
  amount_in: number | string;
  transaction_content: string | null;
}

const DEFAULT_URL = 'https://userapi.sepay.vn/v2';
const TIMEOUT_MS = 8000;

// Chỉ lo việc hỏi SePay, không đụng tới database.
// Tài liệu: https://developer.sepay.vn/vi/sepay-api/v2/giao-dich/danh-sach
@Injectable()
export class SepayApiService {
  constructor(private readonly config: ConfigService) {}

  // Chưa điền SEPAY_API_TOKEN thì web không tự kiểm tra tiền vào
  isReady(): boolean {
    return Boolean(this.config.get<string>('SEPAY_API_TOKEN'));
  }

  // Các khoản tiền vào từ ngày "since", mới nhất trước, tối đa 100 khoản
  async readTransfers(since: Date): Promise<IBankTransfer[]> {
    // Bước 1: tạo địa chỉ, chỉ lấy tiền vào
    const query = new URLSearchParams({
      transfer_type: 'in',
      transaction_date_from: this.toVietnamDay(since),
      per_page: '100',
    });
    const baseUrl = this.config.get<string>('SEPAY_API_URL') || DEFAULT_URL;

    // Bước 2: hỏi SePay, quá 8 giây thì thôi
    const response = await fetch(`${baseUrl}/transactions?${query}`, {
      headers: {
        authorization: `Bearer ${this.config.get<string>('SEPAY_API_TOKEN')}`,
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.status === 401) {
      throw new Error('SePay không nhận SEPAY_API_TOKEN');
    }
    if (!response.ok) throw new Error(`SePay trả lỗi ${response.status}`);

    // Bước 3: chỉ giữ lại những gì cần
    const { data } = (await response.json()) as { data: ISepayTransaction[] };
    return data.map((item) => ({
      reference: item.reference_number || item.id,
      amount: Number(item.amount_in),
      content: item.transaction_content ?? '',
    }));
  }

  // SePay cần ngày theo giờ Việt Nam, dạng "2026-12-24 00:00:00"
  private toVietnamDay(date: Date): string {
    const vietnamTime = new Date(date.getTime() + 7 * 60 * 60 * 1000);
    return `${vietnamTime.toISOString().slice(0, 10)} 00:00:00`;
  }
}
