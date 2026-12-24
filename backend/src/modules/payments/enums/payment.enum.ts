export enum PaymentRecordStatus {
  PENDING = 'PENDING', // chờ khách chuyển tiền
  PAID = 'PAID', // đã nhận đủ tiền
}

export enum TransactionStatus {
  MATCHED = 'MATCHED', // khớp đơn, đã xác nhận
  IGNORED = 'IGNORED', // tiền ra, không liên quan
  REVIEW_REQUIRED = 'REVIEW_REQUIRED', // có tiền vào nhưng cần admin xem lại
}
