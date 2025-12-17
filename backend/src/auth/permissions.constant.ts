import { SystemRole } from '../employee-profile/enums/employee-profile.enums';

export enum Permission {
  // Profile Module
  MANAGE_ALL_PROFILES = 'MANAGE_ALL_PROFILES',
  VIEW_TEAM_PROFILES = 'VIEW_TEAM_PROFILES',
  EDIT_OWN_PROFILE = 'EDIT_OWN_PROFILE',

  // Organization Module
  MANAGE_ORG_STRUCTURE = 'MANAGE_ORG_STRUCTURE',
  VIEW_ORG_STRUCTURE = 'VIEW_ORG_STRUCTURE',

  // Performance Module
  MANAGE_APPRAISALS = 'MANAGE_APPRAISALS',
  CONDUCT_APPRAISALS = 'CONDUCT_APPRAISALS',
  VIEW_OWN_APPRAISAL = 'VIEW_OWN_APPRAISAL',

  // Time Management Module
  MANAGE_ATTENDANCE = 'MANAGE_ATTENDANCE',
  VIEW_TEAM_ATTENDANCE = 'VIEW_TEAM_ATTENDANCE',
  CLOCK_IN_OUT = 'CLOCK_IN_OUT',

  // Recruitment Module (old coarse permissions)
  MANAGE_RECRUITMENT = 'MANAGE_RECRUITMENT',
  VIEW_APPLICATIONS = 'VIEW_APPLICATIONS',

  // Recruitment Module (new fine-grained permissions)
  VIEW_RECRUITMENT = 'VIEW_RECRUITMENT',
  MANAGE_JOB_TEMPLATES = 'MANAGE_JOB_TEMPLATES',
  CREATE_JOB_REQUISITION = 'CREATE_JOB_REQUISITION',
  EDIT_OWN_REQUISITION = 'EDIT_OWN_REQUISITION',
  APPROVE_REQUISITION = 'APPROVE_REQUISITION',
  DELETE_REQUISITION = 'DELETE_REQUISITION',

  // Leaves Module
  MANAGE_LEAVES = 'MANAGE_LEAVES',
  APPROVE_LEAVES = 'APPROVE_LEAVES',
  REQUEST_LEAVE = 'REQUEST_LEAVE',

  // Payroll Module
  MANAGE_PAYROLL = 'MANAGE_PAYROLL',
  APPROVE_PAYROLL = 'APPROVE_PAYROLL',
  VIEW_OWN_PAYSLIP = 'VIEW_OWN_PAYSLIP',
}

export const ROLE_PERMISSIONS: Record<SystemRole, Permission[]> = {
  [SystemRole.SYSTEM_ADMIN]: Object.values(Permission),

  [SystemRole.HR_MANAGER]: [
    Permission.MANAGE_ALL_PROFILES,
    Permission.VIEW_ORG_STRUCTURE,
    Permission.MANAGE_APPRAISALS,
    Permission.MANAGE_ATTENDANCE,
    Permission.MANAGE_LEAVES,
    Permission.APPROVE_PAYROLL,

    // Recruitment (Manager)
    Permission.MANAGE_RECRUITMENT,
    Permission.VIEW_APPLICATIONS,
    Permission.VIEW_RECRUITMENT,
    Permission.MANAGE_JOB_TEMPLATES,
    Permission.CREATE_JOB_REQUISITION,
    Permission.APPROVE_REQUISITION,
    Permission.DELETE_REQUISITION,
  ],

  [SystemRole.HR_ADMIN]: [
    Permission.MANAGE_ALL_PROFILES,
    Permission.VIEW_ORG_STRUCTURE,
    Permission.MANAGE_ATTENDANCE,
    Permission.MANAGE_LEAVES,
  ],

  [SystemRole.HR_EMPLOYEE]: [
    Permission.MANAGE_ALL_PROFILES,
    Permission.VIEW_ORG_STRUCTURE,
    Permission.VIEW_APPLICATIONS,

    // Recruitment (HR Staff)
    Permission.VIEW_RECRUITMENT,          // can view templates + requisitions list/preview
    Permission.CREATE_JOB_REQUISITION,    // can create requisitions
    Permission.EDIT_OWN_REQUISITION,      // later: enforce draft+createdBy in service
  ],

  [SystemRole.PAYROLL_SPECIALIST]: [
    Permission.MANAGE_PAYROLL,
    Permission.VIEW_TEAM_ATTENDANCE,
    Permission.APPROVE_PAYROLL,
    Permission.VIEW_ORG_STRUCTURE,
  ],

  [SystemRole.FINANCE_STAFF]: [
    Permission.APPROVE_PAYROLL,
  ],

  [SystemRole.LEGAL_POLICY_ADMIN]: [
    Permission.MANAGE_PAYROLL,
  ],

  [SystemRole.RECRUITER]: [
    // if you want Recruiter to behave like HR Employee in recruitment,
    // change these to VIEW_RECRUITMENT/CREATE_JOB_REQUISITION/EDIT_OWN_REQUISITION.
    Permission.MANAGE_RECRUITMENT,
    Permission.VIEW_APPLICATIONS,
  ],

  [SystemRole.DEPARTMENT_HEAD]: [
    Permission.VIEW_TEAM_PROFILES,
    Permission.CONDUCT_APPRAISALS,
    Permission.VIEW_TEAM_ATTENDANCE,
    Permission.APPROVE_LEAVES,
  ],

  [SystemRole.DEPARTMENT_EMPLOYEE]: [
    Permission.EDIT_OWN_PROFILE,
    Permission.VIEW_ORG_STRUCTURE,
    Permission.VIEW_OWN_APPRAISAL,
    Permission.CLOCK_IN_OUT,
    Permission.REQUEST_LEAVE,
    Permission.VIEW_OWN_PAYSLIP,
  ],

  [SystemRole.PAYROLL_MANAGER]: [
    Permission.MANAGE_PAYROLL,
    Permission.APPROVE_PAYROLL,
    Permission.VIEW_TEAM_ATTENDANCE,
    Permission.VIEW_ORG_STRUCTURE,
  ],

  [SystemRole.JOB_CANDIDATE]: [
    Permission.VIEW_APPLICATIONS, // only their own flows (and NOT HR endpoints)
  ],
};

export { SystemRole as UserRole } from '../employee-profile/enums/employee-profile.enums';
