import type { DiscoveryItem } from '../../lib/templates/discovery';

export type PickerItem = DiscoveryItem & { image: string; thumbnail: string };
declare const __PICKER_ITEMS__: readonly PickerItem[];
export const pickerItems = __PICKER_ITEMS__;
