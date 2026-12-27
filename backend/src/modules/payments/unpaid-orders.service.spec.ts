import type { Cache } from 'cache-manager';
import { OrdersService } from '../orders/orders.service.js';
import { getExpiredBefore, getPaymentDeadline } from './payment-deadline.js';
import { PaymentsService } from './payments.service.js';
import { SepaySyncService } from './sepay-sync.service.js';
import { UnpaidOrdersService } from './unpaid-orders.service.js';

describe('UnpaidOrdersService', () => {
  // Các service khác đều là giả, chỉ thử thứ tự xử lý
  function create(expiredIds: string[][], sepayAnswers: boolean) {
    const findExpiredOrderIds = vi.fn(async () => expiredIds.shift() ?? []);
    const cancelUnpaid = vi.fn(async (id: string) => {
      if (id === 'loi') throw new Error('Khách vừa tự hủy');
    });
    const setCache = vi.fn();
    const service = new UnpaidOrdersService(
      { findExpiredOrderIds } as unknown as PaymentsService,
      { checkNow: async () => sepayAnswers } as unknown as SepaySyncService,
      { cancelUnpaid } as unknown as OrdersService,
      { set: setCache } as unknown as Cache,
    );
    return { service, cancelUnpaid, setCache };
  }

  it('hủy đơn quá hạn, một đơn lỗi không chặn đơn khác', async () => {
    const ids = ['1', 'loi', '3'];
    const { service, cancelUnpaid, setCache } = create([ids, ids], true);
    await service.run();
    expect(cancelUnpaid.mock.calls.flat()).toEqual(ids);
    expect(setCache).toHaveBeenCalledTimes(1); // kho đổi nên bỏ danh sách áo cũ
  });

  it('không hỏi được SePay thì chưa hủy đơn nào', async () => {
    const { service, cancelUnpaid } = create([['1']], false);
    await service.run();
    expect(cancelUnpaid).not.toHaveBeenCalled();
  });

  it('SePay vừa báo có tiền thì đơn đó không bị hủy', async () => {
    const { service, cancelUnpaid } = create([['1', '2'], ['2']], true);
    await service.run();
    expect(cancelUnpaid.mock.calls.flat()).toEqual(['2']);
  });

  it('hạn trả tiền là 24 giờ sau khi đặt', () => {
    const now = new Date('2026-12-28T10:00:00Z');
    expect(getPaymentDeadline(now)).toEqual(new Date('2026-12-29T10:00:00Z'));
    expect(getExpiredBefore(now)).toEqual(new Date('2026-12-27T10:00:00Z'));
  });
});
