import { Expose } from 'class-transformer';

export class SeasonResponseDto {
  @Expose() id: string;
  @Expose() name: string;
  @Expose() startYear: number | null;
  @Expose() endYear: number | null;
}
