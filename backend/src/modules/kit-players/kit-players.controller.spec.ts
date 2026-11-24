import { Test, TestingModule } from '@nestjs/testing';
import { KitPlayersController } from './kit-players.controller.js';
import { KitPlayersService } from './kit-players.service.js';

describe('KitPlayersController', () => {
  let controller: KitPlayersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [KitPlayersController],
      providers: [KitPlayersService],
    }).compile();

    controller = module.get<KitPlayersController>(KitPlayersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
