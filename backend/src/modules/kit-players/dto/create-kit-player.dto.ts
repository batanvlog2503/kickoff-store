import {
  IsInt,
  IsNumberString,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateKitPlayerDto {
  @IsNumberString()
  playerId: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(99)
  shirtNumber?: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  note?: string;
}
