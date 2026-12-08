import { ApiError } from '../../utils/ApiError.js';
import { verifyAuthToken } from '../../utils/jwt.js';
import { adminRepository } from './admin.repository.js';

export const authenticateAdmin = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    const [scheme, token] = authHeader.split(' ');

    if (scheme !== 'Bearer' || !token) {
      return next(new ApiError(401, 'Admin authentication required'));
    }

    const decoded = verifyAuthToken(token);
    if (!decoded || decoded.role !== 'admin' || !decoded.adminId) {
      return next(new ApiError(403, 'Admin privileges required'));
    }

    const admin = await adminRepository.findById(decoded.adminId);
    if (!admin || !admin.isActive) {
      return next(new ApiError(403, 'Admin account is inactive or does not exist'));
    }

    req.admin = {
      adminId: admin._id.toString(),
      email: admin.email,
      name: admin.name,
      role: 'admin'
    };

    return next();
  } catch (error) {
    return next(error);
  }
};
