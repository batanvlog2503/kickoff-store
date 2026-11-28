import { Module } from '@nestjs/common';
import { ProductImagesService } from './product-images.service.js';
import { ProductImagesController } from './product-images.controller.js';
import { MediaAsset } from '../../entities/media-asset.entity.js';
import { ProductImage } from '../../entities/product-image.entity.js';
import { Product } from '../../entities/product.entity.js';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({  imports: [TypeOrmModule.forFeature([ProductImage, Product, MediaAsset
])],
  controllers: [ProductImagesController],
  providers: [ProductImagesService],
  exports:[ProductImagesService]
})
export class ProductImagesModule {}
