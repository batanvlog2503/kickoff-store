import { Test, TestingModule } from '@nestjs/testing';
import { PlayerImagesService } from './player-images.service.js';

describe('PlayerImagesService', () => {
  let service: PlayerImagesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PlayerImagesService],
    }).compile();

    service = module.get<PlayerImagesService>(PlayerImagesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
