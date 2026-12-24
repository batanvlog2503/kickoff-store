import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('seasons')
export class Season {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: string;

  @Column({ type: 'varchar', length: 30, unique: true })
  name: string;

  @Column({
    name: 'start_year',
    type: 'smallint',
    nullable: true,
  })
  startYear: number | null;

  @Column({
    name: 'end_year',
    type: 'smallint',
    nullable: true,
  })
  endYear: number | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
// CREATE TABLE seasons (
//   id BIGSERIAL PRIMARY KEY,
//   name VARCHAR(30) NOT NULL UNIQUE,
//   start_year SMALLINT NULL,
//   end_year SMALLINT NULL,
//   created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
// );
