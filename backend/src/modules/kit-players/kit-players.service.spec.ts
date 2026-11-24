import { Test, TestingModule } from '@nestjs/testing';
import { KitPlayersService } from './kit-players.service.js';

describe('KitPlayersService', () => {
  let service: KitPlayersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [KitPlayersService],
    }).compile();

    service = module.get<KitPlayersService>(KitPlayersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
