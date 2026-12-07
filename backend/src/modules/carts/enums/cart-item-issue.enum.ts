export enum CartItemIssue { // trạng thái của sản phẩm đó
  UNAVAILABLE = 'UNAVAILABLE', // variant tắt hoặc sản phẩm không ACTIVE
  OUT_OF_STOCK = 'OUT_OF_STOCK', // tồn kho = 0
  INSUFFICIENT_STOCK = 'INSUFFICIENT_STOCK', // quantity > tồn kho
}
