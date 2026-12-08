import { ApiError } from '../utils/ApiError.js';
import { verifyAuthToken } from '../utils/jwt.js';
import { organizationRepository } from '../modules/organization/organization.repository.js';

export const authenticateOrganization = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    const [scheme, token] = authHeader.split(' ');

    if (scheme !== 'Bearer' || !token) {
      return next(new ApiError(401, 'Authentication required. Please provide a valid Bearer token.'));
    }

    const decoded = verifyAuthToken(token);

    if (!decoded || decoded.role !== 'organization' || !decoded.organizationId) {
      return next(new ApiError(401, 'Invalid authentication token'));
    }

    const organization = await organizationRepository.findById(decoded.organizationId);
    if (!organization) {
      return next(new ApiError(401, 'Organization account no longer exists'));
    }

    if (!organization.isActive) {
      return next(
        new ApiError(
          403,
          'This organization account is deactivated. Access to protected resources is blocked.'
        )
      );
    }

    req.user = {
      organizationId: organization._id.toString(),
      role: 'organization',
      email: organization.email,
      organizationName: organization.name
    };

    return next();
  } catch (error) {
    return next(error);
  }
};
