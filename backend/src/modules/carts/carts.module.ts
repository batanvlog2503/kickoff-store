import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CartsService } from './carts.service.js';
import { CartsController } from './carts.controller.js';
import { Cart } from '../../entities/cart.entity.js';
import { CartItem } from '../../entities/cart-item.entity.js';
import { ProductVariant } from '../../entities/product-variant.entity.js';
import { CustomDesign } from '../../entities/custom-design.entity.js';
import { ProductImage } from '../../entities/product-image.entity.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Cart,
      CartItem,
      ProductVariant,
      ProductImage,
      CustomDesign,
    ]),
  ],
  controllers: [CartsController],
  providers: [CartsService],
})
export class CartsModule {}
