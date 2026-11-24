import { Expose, Type } from 'class-transformer';
import { MediaAssetResponseDto } from '../../media-assets/dto/media-asset.response.dto.js';
export class KitSummaryDto {
  @Expose() id: string;
  @Expose() name: string;
  @Expose() slug: string;
}

export class KitPlayerPlayerDto {
  // trả về player
  @Expose() id: string;
  @Expose() fullName: string;
  @Expose() slug: string;
  @Expose() nationality: string | null;

  @Expose()
  @Type(() => MediaAssetResponseDto)
  portraitAsset: MediaAssetResponseDto | null;
}

export class KitPlayerResponseDto {
  @Expose()
  shirtNumber: number | null;
  @Expose()
  note: string | null;

  @Expose()
  @Type(() => KitPlayerPlayerDto)
  player: KitPlayerPlayerDto;

  @Expose()
  @Type(() => KitSummaryDto)
  kitDesign: KitSummaryDto;
}



// kitDesign trả một lần ở ngoài, như player-images
export class KitPlayersByKitResponseDto {
  @Expose()
  @Type(() => KitSummaryDto)
  kitDesign: KitSummaryDto;

  @Expose()
  @Type(() => KitPlayerResponseDto)
  players: KitPlayerResponseDto[];
}


// {
//   "kitDesign": {
//     "id": "1",
//     "name": "Real Madrid Home 2024/25",
//     "slug": "real-madrid-home-2024-25"
//   },
//   "players": [
//     {
//       "shirtNumber": 9,
//       "note": "Tiền đạo",
//       "player": {
//         "id": "1",
//         "fullName": "Kylian Mbappe",
//         "slug": "kylian-mbappe",
//         "nationality": "France",
//         "portraitAsset": null
//       }
//     },
//     {
//       "shirtNumber": 7,
//       "note": "Tiền đạo cánh",
//       "player": {
//         "id": "2",
//         "fullName": "Vinicius Junior",
//         "slug": "vinicius-junior",
//         "nationality": "Brazil",
//         "portraitAsset": null
//       }
//     }
//   ]
// }
