import { Test, TestingModule } from '@nestjs/testing';
import { KitDesignsController } from './kit-designs.controller.js';
import { KitDesignsService } from './kit-designs.service.js';

describe('KitDesignsController', () => {
  let controller: KitDesignsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [KitDesignsController],
      providers: [KitDesignsService],
    }).compile();

    controller = module.get<KitDesignsController>(KitDesignsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
