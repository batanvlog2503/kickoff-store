import { Test, TestingModule } from '@nestjs/testing';
import { PlayerImagesController } from './player-images.controller.js';
import { PlayerImagesService } from './player-images.service.js';

describe('PlayerImagesController', () => {
  let controller: PlayerImagesController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PlayerImagesController],
      providers: [PlayerImagesService],
    }).compile();

    controller = module.get<PlayerImagesController>(PlayerImagesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
