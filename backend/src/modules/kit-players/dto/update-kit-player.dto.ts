import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateKitPlayerDto } from './create-kit-player.dto.js';

// Không đổi playerId: muốn cầu thủ khác thì xóa và thêm mới
export class UpdateKitPlayerDto extends PartialType(
  OmitType(CreateKitPlayerDto, ['playerId'] as const),
) {}
