import { Tag } from 'antd';
import type { Product, SyncState } from '../../types/product';
import { channels } from '../../types/product';
import { channelLabels, syncStateLabels } from '../../utils/format';

const colors: Record<SyncState, string> = {
  not_synced: 'default',
  syncing: 'processing',
  synced: 'success',
  failed: 'error',
};

interface Props {
  product: Product;
}

export function SyncStatusTags({ product }: Props) {
  return (
    <>
      {channels.map((channel) => {
        const state = product.syncStatus[channel];
        return (
          <Tag key={channel} color={colors[state]}>
            {channelLabels[channel]}：{syncStateLabels[state]}
          </Tag>
        );
      })}
    </>
  );
}
