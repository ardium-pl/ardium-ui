import { ArdOption, SearchFn } from './types/item-storage.types';

export function searchInString(searchTerm: string, toSearch: string) {
  if (toSearch === undefined) return false;
  return toSearch.indexOf(searchTerm) !== -1;
}
function normalizeCase(text: string, caseSensitive?: boolean): string {
  return caseSensitive ? text : text.toLowerCase();
}
export const searchFunctions: {
  byLabel: SearchFn;
  byValue: SearchFn;
  byGroup: SearchFn;
  byLabelAndGroup: SearchFn;
  byLabelAndValue: SearchFn;
  byLabelAndGroupAndValue: SearchFn;
} = {
  /**
   * Determines if the item should appear in the search results, based on the label only.
   * @param searchTerm The term to search by.
   * @param item The `ArdOption` item to search in.
   * @param caseSensitive Whether the case of the letters needs to match.
   * @returns `true` if the item matches the search term, otherwise `false`.
   */
  byLabel: (searchTerm: string, item: ArdOption, caseSensitive?: boolean) => {
    const label = normalizeCase(item.label, caseSensitive);
    const isExact = searchTerm === label;
    return [isExact || searchInString(searchTerm, label), isExact];
  },
  /**
   * Determines if the item should appear in the search results, based on the value only.
   * @param searchTerm The term to search by.
   * @param item The `ArdOption` item to search in.
   * @param caseSensitive Whether the case of the letters needs to match.
   * @returns `true` if the item matches the search term, otherwise `false`.
   */
  byValue: (searchTerm: string, item: ArdOption, caseSensitive?: boolean) => {
    const value = normalizeCase(String(item.value), caseSensitive);
    const isExact = searchTerm === value;
    return [isExact || searchInString(searchTerm, value), isExact];
  },
  /**
   * Determines if the item should appear in the search results, based on the group only.
   * @param searchTerm The term to search by.
   * @param item The `ArdOption` item to search in.
   * @param caseSensitive Whether the case of the letters needs to match.
   * @returns `true` if the item matches the search term, otherwise `false`.
   */
  byGroup: (searchTerm: string, item: ArdOption, caseSensitive?: boolean) => {
    const group = normalizeCase(String(item.group), caseSensitive);
    const isExact = searchTerm === group;
    return [isExact || searchInString(searchTerm, group), isExact];
  },
  /**
   * Determines if the item should appear in the search results, based on the label and group.
   * @param searchTerm The term to search by.
   * @param item The `ArdOption` item to search in.
   * @param caseSensitive Whether the case of the letters needs to match.
   * @returns `true` if the item matches the search term, otherwise `false`.
   */
  byLabelAndGroup: (searchTerm: string, item: ArdOption, caseSensitive?: boolean) => {
    const labelMatch = searchFunctions.byLabel(searchTerm, item, caseSensitive);
    const matchData = labelMatch[0] ? ([true, labelMatch[1]] as [boolean, boolean]) : searchFunctions.byGroup(searchTerm, item, caseSensitive);
    return matchData;
  },
  /**
   * Determines if the item should appear in the search results, based on the label and value.
   * @param searchTerm The term to search by.
   * @param item The `ArdOption` item to search in.
   * @param caseSensitive Whether the case of the letters needs to match.
   * @returns `true` if the item matches the search term, otherwise `false`.
   */
  byLabelAndValue: (searchTerm: string, item: ArdOption, caseSensitive?: boolean) => {
    const labelMatch = searchFunctions.byLabel(searchTerm, item, caseSensitive);
    const matchData = labelMatch[0] ? ([true, labelMatch[1]] as [boolean, boolean]) : searchFunctions.byValue(searchTerm, item, caseSensitive);
    return matchData;
  },
  /**
   * Determines if the item should appear in the search results, based on the label, group, and value.
   * @param searchTerm The term to search by.
   * @param item The `ArdOption` item to search in.
   * @param caseSensitive Whether the case of the letters needs to match.
   * @returns `true` if the item matches the search term, otherwise `false`.
   */
  byLabelAndGroupAndValue: (searchTerm: string, item: ArdOption, caseSensitive?: boolean) => {
    const labelAndValueMatch = searchFunctions.byLabelAndValue(searchTerm, item, caseSensitive);
    const matchData = labelAndValueMatch[0]
      ? ([true, labelAndValueMatch[1]] as [boolean, boolean])
      : searchFunctions.byGroup(searchTerm, item, caseSensitive);
    return matchData;
  },
};
