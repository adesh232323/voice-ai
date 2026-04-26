import { IsString, IsNotEmpty, IsOptional, IsObject } from 'class-validator';

export class CreateSessionDto {
  @IsString()
  @IsNotEmpty()
  sessionId!: string;

  @IsString()
  @IsNotEmpty()
  language!: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}
