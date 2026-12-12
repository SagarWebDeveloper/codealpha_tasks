import { validationResult } from 'express-validator';

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const list = errors.array();
    return res.status(400).json({
      success: false,
      message: list[0].msg,
      errors: list.map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

export default validate;
