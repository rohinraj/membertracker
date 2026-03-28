import { validationResult } from 'express-validator';
import * as memberService from '../services/member.service.js';
import { uploadIdCard, getSignedUrlForS3Object, deleteFileFromS3, extractS3KeyFromUrl } from '../utils/s3.js';

/**
 * Member Controller
 * Handles HTTP requests for member management
 */

/**
 * Create a new member
 * POST /api/members
 */
export async function createMemberController(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array(),
      });
    }

    const { email, fullName, orgEmpId, phone } = req.body;

    // Check if email already exists
    const emailTaken = await memberService.emailExists(email);
    if (emailTaken) {
      return res.status(409).json({
        error: 'Email already exists',
        message: 'A member with this email already exists.',
      });
    }

    // Check if org_emp_id already exists
    const orgEmpIdTaken = await memberService.orgEmpIdExists(orgEmpId);
    if (orgEmpIdTaken) {
      return res.status(409).json({
        error: 'Organization Employee ID already exists',
        message: 'This employee ID is already in use.',
      });
    }

    // Use the authenticated user's org_id
    const orgId = req.user.orgId;

    const member = await memberService.createMember({
      email,
      fullName,
      orgEmpId,
      orgId,
      phone,
    });

    res.status(201).json({
      message: 'Member created successfully',
      member,
    });
  } catch (error) {
    console.error('Create member error:', error);
    res.status(500).json({
      error: 'Failed to create member',
      message: error.message,
    });
  }
}

/**
 * Get all members with filtering and pagination
 * GET /api/members
 */
export async function getAllMembersController(req, res) {
  try {
    const { search, teamId, limit, offset } = req.query;

    const options = {
      orgId: req.user.orgId, // Filter by authenticated user's organization
      search,
      teamId: teamId ? parseInt(teamId) : undefined,
      limit: limit ? parseInt(limit) : undefined,
      offset: offset ? parseInt(offset) : undefined,
    };

    const result = await memberService.getAllMembers(options);

    res.status(200).json(result);
  } catch (error) {
    console.error('Get members error:', error);
    res.status(500).json({
      error: 'Failed to retrieve members',
      message: error.message,
    });
  }
}

/**
 * Get member by ID
 * GET /api/members/:id
 */
export async function getMemberByIdController(req, res) {
  try {
    const memberId = parseInt(req.params.id);

    const member = await memberService.getMemberById(memberId);

    if (!member) {
      return res.status(404).json({
        error: 'Member not found',
        message: 'No member found with this ID.',
      });
    }

    // Check if member belongs to the same organization
    if (req.user.role !== 'Admin' && member.org_id !== req.user.orgId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to view this member.',
      });
    }

    // Get signed URL for ID card if it exists
    if (member.id_card_s3_url) {
      try {
        const key = extractS3KeyFromUrl(member.id_card_s3_url);
        if (key) {
          const signedUrl = await getSignedUrlForS3Object(key, 3600); // 1 hour expiry
          member.id_card_signed_url = signedUrl;
        }
      } catch (error) {
        console.error('Error generating signed URL:', error);
        // Continue without signed URL
      }
    }

    res.status(200).json({ member });
  } catch (error) {
    console.error('Get member error:', error);
    res.status(500).json({
      error: 'Failed to retrieve member',
      message: error.message,
    });
  }
}

/**
 * Update member
 * PATCH /api/members/:id
 */
export async function updateMemberController(req, res) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        details: errors.array(),
      });
    }

    const memberId = parseInt(req.params.id);
    const { fullName, orgEmpId, phone, email, idCardInfo } = req.body;

    // Get existing member
    const existingMember = await memberService.getMemberById(memberId);
    if (!existingMember) {
      return res.status(404).json({
        error: 'Member not found',
        message: 'No member found with this ID.',
      });
    }

    // Check if member belongs to the same organization
    if (req.user.role !== 'Admin' && existingMember.org_id !== req.user.orgId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to update this member.',
      });
    }

    // Check email uniqueness if email is being changed
    if (email && email !== existingMember.email) {
      const emailTaken = await memberService.emailExists(email, memberId);
      if (emailTaken) {
        return res.status(409).json({
          error: 'Email already exists',
          message: 'A member with this email already exists.',
        });
      }
    }

    // Check org_emp_id uniqueness if it's being changed
    if (orgEmpId && orgEmpId !== existingMember.org_emp_id) {
      const orgEmpIdTaken = await memberService.orgEmpIdExists(orgEmpId, memberId);
      if (orgEmpIdTaken) {
        return res.status(409).json({
          error: 'Organization Employee ID already exists',
          message: 'This employee ID is already in use.',
        });
      }
    }

    const updates = { fullName, orgEmpId, phone, email, idCardInfo };
    const updatedMember = await memberService.updateMember(memberId, updates);

    res.status(200).json({
      message: 'Member updated successfully',
      member: updatedMember,
    });
  } catch (error) {
    console.error('Update member error:', error);
    res.status(500).json({
      error: 'Failed to update member',
      message: error.message,
    });
  }
}

/**
 * Delete member
 * DELETE /api/members/:id
 */
export async function deleteMemberController(req, res) {
  try {
    const memberId = parseInt(req.params.id);

    // Get existing member to check organization and S3 file
    const existingMember = await memberService.getMemberById(memberId);
    if (!existingMember) {
      return res.status(404).json({
        error: 'Member not found',
        message: 'No member found with this ID.',
      });
    }

    // Check if member belongs to the same organization
    if (req.user.role !== 'Admin' && existingMember.org_id !== req.user.orgId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to delete this member.',
      });
    }

    // Delete ID card from S3 if it exists
    if (existingMember.id_card_s3_url) {
      try {
        const key = extractS3KeyFromUrl(existingMember.id_card_s3_url);
        if (key) {
          await deleteFileFromS3(key);
        }
      } catch (error) {
        console.error('Error deleting S3 file:', error);
        // Continue with member deletion even if S3 delete fails
      }
    }

    const deleted = await memberService.deleteMember(memberId);

    if (!deleted) {
      return res.status(404).json({
        error: 'Member not found',
        message: 'No member found with this ID.',
      });
    }

    res.status(200).json({
      message: 'Member deleted successfully',
    });
  } catch (error) {
    console.error('Delete member error:', error);

    // Handle foreign key constraint violations
    if (error.code === '23503') {
      return res.status(400).json({
        error: 'Cannot delete member',
        message: 'This member is referenced by other records (teams, tasks, etc.) and cannot be deleted.',
      });
    }

    res.status(500).json({
      error: 'Failed to delete member',
      message: error.message,
    });
  }
}

/**
 * Upload ID card for member
 * POST /api/members/:id/upload-id-card
 */
export async function uploadIdCardController(req, res) {
  try {
    const memberId = parseInt(req.params.id);

    // Get existing member
    const existingMember = await memberService.getMemberById(memberId);
    if (!existingMember) {
      return res.status(404).json({
        error: 'Member not found',
        message: 'No member found with this ID.',
      });
    }

    // Check if member belongs to the same organization
    if (req.user.role !== 'Admin' && existingMember.org_id !== req.user.orgId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to update this member.',
      });
    }

    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).json({
        error: 'No file uploaded',
        message: 'Please provide an ID card image.',
      });
    }

    // Delete old ID card if it exists
    if (existingMember.id_card_s3_url) {
      try {
        const oldKey = extractS3KeyFromUrl(existingMember.id_card_s3_url);
        if (oldKey) {
          await deleteFileFromS3(oldKey);
        }
      } catch (error) {
        console.error('Error deleting old S3 file:', error);
        // Continue with upload even if old file deletion fails
      }
    }

    // Upload to S3
    const uploadResult = await uploadIdCard(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype,
      existingMember.org_emp_id
    );

    // Update member with S3 URL
    const updatedMember = await memberService.updateMember(memberId, {
      idCardS3Url: uploadResult.location,
    });

    // Generate signed URL for immediate access
    const signedUrl = await getSignedUrlForS3Object(uploadResult.key, 3600);

    res.status(200).json({
      message: 'ID card uploaded successfully',
      member: updatedMember,
      signedUrl,
    });
  } catch (error) {
    console.error('Upload ID card error:', error);
    res.status(500).json({
      error: 'Failed to upload ID card',
      message: error.message,
    });
  }
}

/**
 * Get member teams
 * GET /api/members/:id/teams
 */
export async function getMemberTeamsController(req, res) {
  try {
    const memberId = parseInt(req.params.id);

    // Check if member exists
    const member = await memberService.getMemberById(memberId);
    if (!member) {
      return res.status(404).json({
        error: 'Member not found',
        message: 'No member found with this ID.',
      });
    }

    // Check organization access
    if (req.user.role !== 'Admin' && member.org_id !== req.user.orgId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'You do not have permission to view this member.',
      });
    }

    const teams = await memberService.getTeamsForMember(memberId);

    res.status(200).json({ teams });
  } catch (error) {
    console.error('Get member teams error:', error);
    res.status(500).json({
      error: 'Failed to retrieve member teams',
      message: error.message,
    });
  }
}

/**
 * Get member statistics
 * GET /api/members/statistics
 */
export async function getMemberStatisticsController(req, res) {
  try {
    const { orgId } = req.user;

    const statistics = await memberService.getMemberStatistics(orgId);

    res.status(200).json(statistics);
  } catch (error) {
    console.error('Get member statistics error:', error);
    res.status(500).json({
      error: 'Failed to retrieve member statistics',
      message: error.message,
    });
  }
}
