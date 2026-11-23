import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumberString,
  IsOptional,
} from 'class-validator';
import { PlayerImageType } from '../enums/player-image-type.enum.js';

export class CreatePlayerImageDto {
  @IsNumberString()
  mediaAssetId: string;

  @IsOptional()
  @IsEnum(PlayerImageType)
  imageType?: PlayerImageType;

  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}
