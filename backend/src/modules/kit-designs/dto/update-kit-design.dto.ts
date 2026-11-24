import { PartialType } from '@nestjs/mapped-types';
import { CreateKitDesignDto } from './create-kit-design.dto.js';

export class UpdateKitDesignDto extends PartialType(CreateKitDesignDto) {}
