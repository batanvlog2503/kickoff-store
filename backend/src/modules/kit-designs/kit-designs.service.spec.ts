import { Test, TestingModule } from '@nestjs/testing';
import { KitDesignsService } from './kit-designs.service.js';

describe('KitDesignsService', () => {
  let service: KitDesignsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [KitDesignsService],
    }).compile();

    service = module.get<KitDesignsService>(KitDesignsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
