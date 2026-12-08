import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { organizationRepository } from './organization.repository.js';
import { ApiError } from '../../utils/ApiError.js';
import { signAuthToken } from '../../utils/jwt.js';
import {
  uploadImageAsset,
  deleteFromCloudinary
} from '../../config/cloudinary.js';

const toSlug = (text) => {
  const base = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'organization';
};

const generateUniqueSlug = async (name) => {
  const baseSlug = toSlug(name);
  const existing = await organizationRepository.findBySlug(baseSlug);
  if (!existing) return baseSlug;
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${baseSlug}-${suffix}`;
};

export const sanitizeOrganization = (org) => {
  if (!org) return null;
  return {
    id: org._id.toString(),
    name: org.name,
    slug: org.slug,
    email: org.email,
    phone: org.phone,
    logoUrl: org.logo?.url || '',
    description: org.description || '',
    isActive: org.isActive,
    lastLoginAt: org.lastLoginAt,
    createdAt: org.createdAt,
    updatedAt: org.updatedAt
  };
};

export const organizationService = {
  async register({ name, email, phone, password, description, logoFile }) {
    const existing = await organizationRepository.findByEmail(email);
    if (existing) {
      throw new ApiError(409, 'An organization with this email already exists');
    }

    let logo = { url: '', publicId: '' };
    if (logoFile) {
      logo = await uploadImageAsset(logoFile, 'eventflow/organizations/logos');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const slug = await generateUniqueSlug(name);

    const organization = await organizationRepository.create({
      name,
      slug,
      email,
      phone,
      passwordHash,
      logo,
      description,
      lastLoginAt: new Date()
    });

    const token = signAuthToken({
      organizationId: organization._id.toString(),
      role: 'organization'
    });

    return {
      organization: sanitizeOrganization(organization),
      token
    };
  },

  async login({ email, password }) {
    const organization = await organizationRepository.findByEmail(email, {
      includePassword: true
    });

    if (!organization) {
      throw new ApiError(401, 'Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(password, organization.passwordHash);
    if (!isPasswordValid) {
      throw new ApiError(401, 'Invalid email or password');
    }

    if (!organization.isActive) {
      throw new ApiError(
        403,
        'This organization account is deactivated. Please contact the platform administrator.'
      );
    }

    const updated = await organizationRepository.updateById(organization._id, {
      lastLoginAt: new Date()
    });

    const token = signAuthToken({
      organizationId: organization._id.toString(),
      role: 'organization'
    });

    return {
      organization: sanitizeOrganization(updated || organization),
      token
    };
  },

  async getProfile(organizationId) {
    const organization = await organizationRepository.findById(organizationId);
    if (!organization) {
      throw new ApiError(404, 'Organization not found');
    }
    return sanitizeOrganization(organization);
  },

  async updateProfile(organizationId, { name, phone, description, logoFile }) {
    const existing = await organizationRepository.findById(organizationId);
    if (!existing) {
      throw new ApiError(404, 'Organization not found');
    }

    const updates = {};
    if (name !== undefined) updates.name = name;
    if (phone !== undefined) updates.phone = phone;
    if (description !== undefined) updates.description = description;

    if (logoFile) {
      const uploaded = await uploadImageAsset(
        logoFile,
        'eventflow/organizations/logos'
      );
      if (existing.logo?.publicId) {
        await deleteFromCloudinary(existing.logo.publicId).catch(() => null);
      }
      updates.logo = uploaded;
    }

    const updated = await organizationRepository.updateById(organizationId, updates);
    return sanitizeOrganization(updated);
  }
};
