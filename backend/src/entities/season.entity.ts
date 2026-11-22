import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('seasons')
export class Season {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: string;

  @Column({ type: 'varchar', length: 30, unique: true })
  name: string;

  @Column({
    name: 'start_year',
    type: 'smallint',
    unsigned: true,
    nullable: true,
  })
  startYear: number | null;

  @Column({
    name: 'end_year',
    type: 'smallint',
    unsigned: true,
    nullable: true,
  })
  endYear: number | null;

  @CreateDateColumn({ name: 'created_at', type: 'datetime' })
  createdAt: Date;
}
// CREATE TABLE seasons (
//   id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
//   name VARCHAR(30) NOT NULL UNIQUE,
//   start_year SMALLINT UNSIGNED NULL,
//   end_year SMALLINT UNSIGNED NULL,
//   created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
// ) ENGINE=InnoDB;
