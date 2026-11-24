import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import type { KitDesign } from './kit-design.entity.js';
import type { Player } from './player.entity.js';

@Entity('kit_players')
export class KitPlayer {
  // càu thủ nào với mẫu áo nào
  @PrimaryColumn({ name: 'kit_design_id', type: 'bigint', unsigned: true })
  kitDesignId: string;

  @PrimaryColumn({ name: 'player_id', type: 'bigint', unsigned: true })
  playerId: string;

  @ManyToOne('KitDesign', { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'kit_design_id' })
  kitDesign: KitDesign;

  // Không khai onDelete => RESTRICT
  @ManyToOne('Player', { nullable: false, eager: true })
  @JoinColumn({ name: 'player_id' })
  player: Player;

  @Column({
    name: 'shirt_number',
    type: 'tinyint',
    unsigned: true,
    nullable: true,
  })
  shirtNumber: number | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  note: string | null;
}
// Bảng kit_players gắn cầu thủ với mẫu áo (ví dụ Vinicius mặc Real Madrid Home 24/25, số 7). Đây là bảng nối nhiều-nhiều
//  có thêm cột (shirt_number, note), khóa chính ghép (kit_design_id, player_id).
// CREATE TABLE kit_players (
//   kit_design_id BIGINT UNSIGNED NOT NULL,
//   player_id BIGINT UNSIGNED NOT NULL,
//   shirt_number TINYINT UNSIGNED NULL,
//   note VARCHAR(255) NULL,

//   PRIMARY KEY (kit_design_id, player_id),

//   CONSTRAINT fk_kp_kit
//     FOREIGN KEY (kit_design_id) REFERENCES kit_designs(id)
//     ON DELETE CASCADE,

//   CONSTRAINT fk_kp_player
//     FOREIGN KEY (player_id) REFERENCES players(id)
//     ON DELETE CASCADE
// ) ENGINE=InnoDB;
