import { Module } from '@nestjs/common';
import { ProductVariantsService } from './product-variants.service.js';
import { ProductVariantsController } from './product-variants.controller.js';
import { Product } from '../../entities/product.entity.js';
import { ProductVariant } from '../../entities/product-variant.entity.js';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [TypeOrmModule.forFeature([ProductVariant, Product])],
  controllers: [ProductVariantsController],
  providers: [ProductVariantsService],
  exports: [ProductVariantsService],
})
export class ProductVariantsModule {}
