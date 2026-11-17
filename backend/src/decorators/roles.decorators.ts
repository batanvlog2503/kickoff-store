import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../modules/users/enums/user.enum.js';

// @Roles(UserRole.ADMIN): ghi nhãn “route này cần quyền gì”

// Nó chỉ lưu metadata roles = [ADMIN] lên route. Tự nó không chặn ai. Giống tờ giấy dán lên cửa: “chỉ ADMIN được vào”.
export const ROLES_KEY = 'roles';
// ROLES_KEY = 'roles': tên nhãn.
// SetMetadata('roles', roles): lưu lên route: roles → ['CUSTOMER']
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
// Decorator là gì

// Decorator là cú pháp @Tên() đặt ngay trên class, method hoặc tham số. Nó gắn thêm thông tin hoặc hành vi cho thứ nằm bên dưới mà không phải sửa code bên trong.

// Bạn đã dùng rất nhiều rồi: @Controller(), @Get(), @Injectable(), @Body(), @IsEmail().

// Riêng @Roles(UserRole.ADMIN) của mình là decorator gắn metadata (một nhãn): nó chỉ ghi lại “route này cần role ADMIN”. Nó không tự chặn ai cả. Người đọc nhãn và quyết định chặn là RolesGuard.

// Vì sao không dùng middleware

// Điểm khác biệt cốt lõi: middleware không biết route nào đang được gọi, nên không đọc được nhãn @Roles().

// Thêm một lý do

// Middleware chạy trước guard, lúc đó req.user chưa được JWT strategy gắn vào. Còn RolesGuard chạy sau JwtAuthGuard, nên req.user.role đã sẵn sàng.

// Tóm tắt
// Decorator: nhãn khai báo “cần quyền gì”.
// Guard: người đọc nhãn và quyết định cho qua hay chặn.
// Middleware: hợp với việc chung cho mọi request (log, cookie-parser, helmet), không hợp với phân quyền theo từng route.