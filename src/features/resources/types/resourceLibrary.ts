import type { Resource, ResourceFolder } from '@/features/resources/types/resource';
import type { PYQFolder, PYQRecord } from '@/features/resources/types/pyq';

export interface ResourceLibraryData {
  resources: Resource[];
  resourceFolders: ResourceFolder[];
  pyqRecords: PYQRecord[];
  pyqFolders: PYQFolder[];
}

export type ResourceSection = 'faculty' | 'pyq';
export type FolderDeletionPolicy = 'move_to_unorganized' | 'delete_contents';
