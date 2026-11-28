import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsNumberString,
} from 'class-validator';

export class ReorderProductImagesDto {
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsNumberString({}, { each: true })
  imageIds: string[];
}
