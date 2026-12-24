import { Module } from '@nestjs/common';
import { ProductsService } from './products.service.js';
import { ProductsController } from './products.controller.js';
import { KitDesign } from '../../entities/kit-design.entity.js';
import { Product } from '../../entities/product.entity.js';
import { ProductVariant } from '../../entities/product-variant.entity.js';
import { ProductImage } from '../../entities/product-image.entity.js';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [TypeOrmModule.forFeature([Product, KitDesign, ProductVariant, ProductImage])],
  controllers: [ProductsController],
  providers: [ProductsService],
  exports: [ProductsService],
})
export class ProductsModule {}
