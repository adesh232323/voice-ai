import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsObject,
  IsOptional,
  IsISO8601,
} from 'class-validator';

export class AddEventDto {
  @IsString()
  @IsNotEmpty()
  eventId!: string;

  @IsEnum(['user_speech', 'bot_speech', 'system'])
  @IsNotEmpty()
  type!: string;

  @IsObject()
  payload!: Record<string, unknown>;

  @IsOptional()
  @IsISO8601()
  timestamp?: string;
}
