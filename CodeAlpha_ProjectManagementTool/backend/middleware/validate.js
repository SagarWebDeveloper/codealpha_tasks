import { validationResult } from 'express-validator';

export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const array = errors.array();
    return res.status(400).json({
      success: false,
      message: array[0].msg,
      data: { errors: array },
    });
  }
  return next();
};

export default validate;
