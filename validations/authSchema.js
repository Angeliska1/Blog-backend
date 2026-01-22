import Joi from "joi";

export const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().pattern(new RegExp("[a-zA-Z-0-9]{3,30}$")).required()
  .messages({
    "string.pattern.base": 
    "Password must be between 3 and 30 characters and contain only letters and numbers(no symbols or spaces)"
  })
});

export const getUserByIdSchema = Joi.object({
  id: Joi.string().hex().length(24).required()
});

export const createSchema = Joi.object({
  firstName: Joi.string().min(3).max(20).required(),
  lastName: Joi.string().min(3).max(20).required(),
  email: Joi.string().email().required(),
  password: Joi.string().pattern(new RegExp("[a-zA-Z-0-9]{3,30}$")).required()
  .messages({
    "string.pattern.base": 
    "Password must be between 3 and 30 characters and contain only letters and numbers(no symbols or spaces)"
  }),
  role: Joi.string().valid("reader", "author", "admin").default("reader")
})

export const updateUserSchema = Joi.object({
  firstName: Joi.string().min(3).max(20),
  lastName: Joi.string().min(3).max(20),
  email: Joi.string().email(),
  password: Joi.string().pattern(new RegExp("[a-zA-Z-0-9]{3,30}$")),
  role: Joi.string().valid("reader", "author", "admin").default("reader")
}).min(1);

export const deleteUserSchema = Joi.object({
  id: Joi.string().hex().length(24).required().messages({
    "string.hex": "User ID must be a valid hex string",
    "string.length": "User ID must be 24 characters long",
    "any.required": "User ID is required",
  })
})

export const searchUserSchema = Joi.object({
  name: Joi.string().min(3).max(50).required()
}).min(1);