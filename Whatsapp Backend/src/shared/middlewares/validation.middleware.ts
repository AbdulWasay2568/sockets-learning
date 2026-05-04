import { Request, Response, NextFunction } from 'express';
import { ZodType, ZodError } from 'zod';
import { ValidationError } from '../utils/errors.utils';

export const validate = (schema: ZodType) => {
    return (req: Request, res: Response, next: NextFunction) => {
        try{
            const validated = schema.parse({
                body: req.body,
                query: req.query,
                params: req.params,
                file: req.file,
            }) as Record<string, any>;

            req.body = validated.body;
            
            next();
        }catch (error) {
            if (error instanceof ZodError) {
                const errorMessages = error.issues.map((issue: any) => {
                    const path = issue.path.join('.');
                    return `${path}: ${issue.message}`;
                });
                const validationError = new ValidationError('Validation failed', errorMessages);
                res.status(validationError.statusCode).json({
                    error: validationError.message,
                    details: errorMessages,
                });
            } else {
                next(error);
            }
        }
    }
}
