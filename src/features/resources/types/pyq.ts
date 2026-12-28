import type { ResourceOwnership } from '@/features/resources/types/resource';

export interface PYQRecord extends ResourceOwnership {
  id: string;
  fileId: string;
  fileName: string;
  fileExtension: string;
  fileSize: number;
  folderId: string | null;
  academicYear: string;
  examinationType: string;
  unitId?: string;
  description: string;
  uploadedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface PYQFolder extends ResourceOwnership {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface PYQInput {
  academicYear: string;
  examinationType: string;
  unitId?: string;
  description: string;
  folderId: string | null;
}

export interface PYQFolderInput {
  name: string;
}
