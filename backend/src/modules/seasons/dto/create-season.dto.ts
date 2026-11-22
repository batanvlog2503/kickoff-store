import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateSeasonDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  name: string; // ví dụ "2024-2025"

  @IsOptional()
  @IsInt()
  @Min(1850)
  @Max(2100)
  startYear?: number;

  @IsOptional()
  @IsInt()
  @Min(1850)
  @Max(2100)
  endYear?: number;
}
