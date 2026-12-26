import type { ProductStatus } from '../../../api/admin.ts'

// ACTIVE: đang bán. INACTIVE: tạm ẩn. ARCHIVED: ngừng bán nhưng giữ lại vì đã có trong đơn cũ
export const productStatuses: ProductStatus[] = ['ACTIVE', 'INACTIVE', 'ARCHIVED']
