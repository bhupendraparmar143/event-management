import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const signAuthToken = (payload, expiresIn = env.JWT_EXPIRES_IN) => {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn });
};

export const verifyAuthToken = (token) => {
  return jwt.verify(token, env.JWT_SECRET);
};
