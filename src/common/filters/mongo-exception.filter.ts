import {
  type ArgumentsHost,
  Catch,
  HttpStatus,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import type { Response } from 'express';
import { Error as MongooseError } from 'mongoose';

interface MongoDriverError {
  code?: number;
  keyPattern?: Record<string, unknown>;
  keyValue?: Record<string, unknown>;
}

/**
 * Translates Mongoose validation/cast errors and MongoDB duplicate-key errors
 * into clean HTTP 400/409 responses while delegating all other exceptions.
 */
@Catch()
export class MongoExceptionFilter extends BaseExceptionFilter {
  override catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    if (exception instanceof MongooseError.ValidationError) {
      response.status(HttpStatus.BAD_REQUEST).json({
        statusCode: HttpStatus.BAD_REQUEST,
        error: 'ValidationError',
        message: Object.values(exception.errors).map((e) => e.message),
      });
      return;
    }

    if (exception instanceof MongooseError.CastError) {
      response.status(HttpStatus.BAD_REQUEST).json({
        statusCode: HttpStatus.BAD_REQUEST,
        error: 'BadRequest',
        message: `Invalid value for ${exception.path}`,
      });
      return;
    }

    const mongoErr = exception as MongoDriverError;
    if (mongoErr?.code === 11000) {
      const fields = Object.keys(mongoErr.keyPattern ?? mongoErr.keyValue ?? {});
      response.status(HttpStatus.CONFLICT).json({
        statusCode: HttpStatus.CONFLICT,
        error: 'Conflict',
        message: fields.length
          ? `Duplicate value for field(s): ${fields.join(', ')}`
          : 'Duplicate key conflict',
      });
      return;
    }

    super.catch(exception, host);
  }
}
