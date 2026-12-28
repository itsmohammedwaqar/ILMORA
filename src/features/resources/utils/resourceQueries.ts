import type { Resource } from '@/features/resources/types/resource';
import type { PYQRecord } from '@/features/resources/types/pyq';
import type { ResourceSection } from '@/features/resources/types/resourceLibrary';

export type ResourceFolderSelection = 'all' | 'unorganized' | string;
export type ResourceSortOrder = 'newest' | 'oldest';

export interface ResourceQueryOptions {
  section: ResourceSection;
  folderSelection: ResourceFolderSelection;
  search: string;
  sortOrder: ResourceSortOrder;
  extensionFilter: string;
  yearFilter: string;
  examFilter: string;
}

export function filterResourceRecords(
  records: Array<Resource | PYQRecord>,
  options: ResourceQueryOptions,
): Array<Resource | PYQRecord> {
  const query = options.search.trim().toLocaleLowerCase();
  return records
    .filter((item) => {
      if (options.folderSelection === 'unorganized' && item.folderId !== null) return false;
      if (
        options.folderSelection !== 'all' &&
        options.folderSelection !== 'unorganized' &&
        item.folderId !== options.folderSelection
      ) {
        return false;
      }
      if (
        options.section === 'faculty' &&
        options.extensionFilter !== 'all' &&
        item.fileExtension !== options.extensionFilter
      ) {
        return false;
      }
      let searchablePYQ = '';
      if (options.section === 'pyq') {
        const pyq = item as PYQRecord;
        if (options.yearFilter !== 'all' && pyq.academicYear !== options.yearFilter) return false;
        if (options.examFilter !== 'all' && pyq.examinationType !== options.examFilter)
          return false;
        searchablePYQ = `${pyq.academicYear} ${pyq.examinationType}`;
      }
      if (!query) return true;
      return `${item.fileName} ${item.description} ${searchablePYQ}`
        .toLocaleLowerCase()
        .includes(query);
    })
    .sort((left, right) => {
      const chronologicalOrder = left.uploadedAt.localeCompare(right.uploadedAt);
      return options.sortOrder === 'newest' ? -chronologicalOrder : chronologicalOrder;
    });
}
