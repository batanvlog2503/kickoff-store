import { Expose } from 'class-transformer';

export class MediaAssetResponseDto {
  @Expose()
  id: string;
  @Expose()
  publicUrl: string | null;
  @Expose()
  originalFilename: string | null;
  @Expose()
  mimeType: string;
  @Expose()
  fileSize: number;
  @Expose()
  width: number | null;
  @Expose()
  height: number | null;
  @Expose()
  createdAt: Date;
}
