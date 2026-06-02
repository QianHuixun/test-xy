import { Button, Drawer, Progress, Space, Statistic, Tag, Typography } from 'antd';
import type { Channel } from '../../types/product';
import type { BatchSyncSummary, SyncTaskState, SyncTaskVM } from '../../types/sync';
import { channelLabels, formatDuration } from '../../utils/format';

const taskColors: Record<SyncTaskState, string> = {
  pending: 'default',
  running: 'processing',
  success: 'success',
  failed: 'error',
};

const taskLabels: Record<SyncTaskState, string> = {
  pending: '排队中',
  running: '同步中',
  success: '成功',
  failed: '失败',
};

interface Props {
  open: boolean;
  batchState: 'idle' | 'running' | 'finished';
  tasks: SyncTaskVM[];
  summary: BatchSyncSummary;
  onClose: () => void;
  onStart: () => void;
  onRetryTask: (taskId: string) => void;
  onRetryFailed: () => void;
}

function ChannelText({ channel }: { channel: Channel }) {
  return <span>{channelLabels[channel]}</span>;
}

export function BatchSyncPanel({
  open,
  batchState,
  tasks,
  summary,
  onClose,
  onStart,
  onRetryTask,
  onRetryFailed,
}: Props) {
  const percent = summary.total ? Math.round((summary.completed / summary.total) * 100) : 0;
  const running = batchState === 'running';

  return (
    <Drawer title="批量同步" open={open} width={720} onClose={onClose} closable={!running}>
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Progress percent={percent} status={summary.failed > 0 ? 'exception' : 'active'} />
        <Space wrap>
          <Statistic title="总任务" value={summary.total} />
          <Statistic title="完成" value={summary.completed} />
          <Statistic title="成功" value={summary.success} />
          <Statistic title="失败" value={summary.failed} />
          <Statistic title="进行中" value={summary.running} />
          <Statistic title="排队" value={summary.pending} />
        </Space>
        <Space>
          <Button type="primary" disabled={running || summary.pending === 0} onClick={onStart}>
            开始同步
          </Button>
          <Button disabled={running || summary.failed === 0} onClick={onRetryFailed}>
            重试全部失败项
          </Button>
        </Space>
        <div className="task-list">
          {tasks.map((task) => (
            <div key={task.id} className={`task-row ${task.state === 'failed' ? 'failed' : ''}`}>
              <div>
                <Typography.Text strong>{task.productName}</Typography.Text>
                <div className="task-meta">
                  <Tag><ChannelText channel={task.channel} /></Tag>
                  <Tag color={taskColors[task.state]}>{taskLabels[task.state]}</Tag>
                  <span className="muted">耗时：{formatDuration(task.durationMs)}</span>
                </div>
                {task.message ? <Typography.Text type="secondary">{task.message}</Typography.Text> : null}
              </div>
              {task.state === 'failed' ? (
                <Button size="small" disabled={running} onClick={() => onRetryTask(task.id)}>
                  重试
                </Button>
              ) : null}
            </div>
          ))}
        </div>
      </Space>
    </Drawer>
  );
}
