import { OrderStatus } from '../enums/order-status.enum.js';
import { ALLOWED_TRANSITIONS } from './order-status.transitions.js';

describe('chuyển trạng thái đơn', () => {
  it('không được nhảy cóc từ chờ xác nhận sang đang giao', () => {
    expect(ALLOWED_TRANSITIONS[OrderStatus.PENDING]).not.toContain(
      OrderStatus.SHIPPED,
    );
  });

  it('hàng đã giao đi thì không hủy được, chỉ hoàn trả', () => {
    expect(ALLOWED_TRANSITIONS[OrderStatus.SHIPPED]).toEqual([
      OrderStatus.DELIVERED,
      OrderStatus.RETURNED,
    ]);
  });

  it('đơn đã hủy hoặc hoàn trả là kết thúc', () => {
    expect(ALLOWED_TRANSITIONS[OrderStatus.CANCELLED]).toEqual([]);
    expect(ALLOWED_TRANSITIONS[OrderStatus.RETURNED]).toEqual([]);
  });
});
