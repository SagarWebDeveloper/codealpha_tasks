import ProjectMember from '../models/ProjectMember.js';
import HttpError from './httpError.js';

export const getMembership = (projectId, userId) =>
  ProjectMember.findOne({ projectId, userId });

export const assertProjectMember = async (projectId, userId) => {
  const membership = await ProjectMember.findOne({ projectId, userId });
  if (!membership) {
    throw new HttpError(403, 'You are not a member of this project');
  }
  return membership;
};

export const assertProjectAdmin = async (projectId, userId) => {
  const membership = await assertProjectMember(projectId, userId);
  if (!['owner', 'admin'].includes(membership.role)) {
    throw new HttpError(403, 'This action requires an admin or owner role');
  }
  return membership;
};
