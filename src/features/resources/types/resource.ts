export interface ResourceOwnership {
  semesterId: string;
  subjectId: string;
  componentId: string;
}

export interface Resource extends ResourceOwnership {
  id: string;
  fileId: string;
  fileName: string;
  fileExtension: string;
  fileSize: number;
  folderId: string | null;
  description: string;
  uploadedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface ResourceFolder extends ResourceOwnership {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface ResourceInput {
  description: string;
  folderId: string | null;
}

export interface ResourceFolderInput {
  name: string;
}
