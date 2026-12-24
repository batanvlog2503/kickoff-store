import { PartialType } from '@nestjs/swagger';
import { CreateUserAddressDto } from './create-user-address.dto.js';

// Giống CreateUserAddressDto nhưng field nào cũng có thể bỏ trống
export class UpdateUserAddressDto extends PartialType(CreateUserAddressDto) {}
