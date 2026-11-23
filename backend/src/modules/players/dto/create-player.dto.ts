import {
  IsDateString, IsNotEmpty, IsNumberString, IsOptional,
  IsString, Matches, MaxLength,
} from 'class-validator';

export class CreatePlayerDto {
  @IsString() @IsNotEmpty() @MaxLength(150)
  fullName: string;

  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, { message: 'slug chỉ gồm chữ thường, số và dấu gạch ngang' })
  @MaxLength(180)
  slug: string;

  @IsOptional() @IsString() @MaxLength(100)
  nationality?: string;

  @IsOptional() @IsDateString()
  dateOfBirth?: string; // 'YYYY-MM-DD'

  @IsOptional() @IsNumberString()
  portraitAssetId?: string;

  @IsOptional() @IsString()
  description?: string;
}