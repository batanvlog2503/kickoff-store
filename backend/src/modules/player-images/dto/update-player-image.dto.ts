import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreatePlayerImageDto } from './create-player-image.dto.js';

// Không cho đổi mediaAssetId: muốn ảnh khác thì xóa và thêm mới
export class UpdatePlayerImageDto extends PartialType(
  OmitType(CreatePlayerImageDto, ['mediaAssetId'] as const),
) {}
