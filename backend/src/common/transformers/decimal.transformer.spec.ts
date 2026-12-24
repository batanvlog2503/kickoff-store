import { decimalTransformer } from './decimal.transformer.js';

describe('decimalTransformer', () => {
  it('đổi chuỗi của database thành số', () => {
    expect(decimalTransformer.from('150000.50')).toBe(150000.5);
  });

  it('số 0 vẫn là 0, không bị thành null', () => {
    expect(decimalTransformer.from('0.00')).toBe(0);
  });

  it('null vẫn là null', () => {
    expect(decimalTransformer.from(null)).toBeNull();
  });
});
