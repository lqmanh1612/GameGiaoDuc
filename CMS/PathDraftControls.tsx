import React, { useState } from 'react';

type Draft = { title: string; sortOrder: number; version: number };
export type PathRow = {
  id: string;
  title: string;
  sortOrder: number;
  status: string;
  draft?: Draft | null;
  publishedRevisionId?: string | null;
  unitId?: string;
};
type Api = (path: string, body?: unknown) => Promise<any>;
type Run = (task: () => Promise<void>) => Promise<void>;

export function PathMetadata({
  kind,
  row,
  api,
  run,
  reload,
}: {
  kind: 'topics' | 'units';
  row: PathRow;
  api: Api;
  run: Run;
  reload: () => Promise<unknown>;
}) {
  const [editing, setEditing] = useState<Draft | null>(null);
  const label = kind === 'topics' ? 'chủ đề' : 'chương';
  const route = '/cms/' + kind + '/' + row.id;
  const dirty =
    editing && (editing.title !== row.draft?.title || editing.sortOrder !== row.draft?.sortOrder);
  const canPublish =
    row.status !== 'PUBLISHED' || Boolean(row.draft && row.draft.title !== row.title);
  return (
    <div className="path-metadata">
      <div className="actions">
        <button
          type="button"
          onClick={() =>
            void run(async () => {
              setEditing(await api(route + '/open-draft', {}));
              await reload();
            })
          }
        >
          {editing ? 'Tải lại bản nháp ' : 'Sửa thông tin '}
          {label}
        </button>
        <button
          type="button"
          disabled={Boolean(dirty) || !canPublish}
          onClick={() =>
            void run(async () => {
              await api(route + '/publish', {
                version: editing?.version ?? row.draft?.version ?? 1,
              });
              setEditing(null);
              await reload();
            })
          }
        >
          Xuất bản {label}
        </button>
      </div>
      {editing && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void run(async () => {
              setEditing(
                await api(route + '/draft', {
                  title: editing.title,
                  sortOrder: editing.sortOrder,
                  version: editing.version,
                }),
              );
              await reload();
            });
          }}
        >
          <p>Thông tin đã xuất bản sẽ đổi sau khi bạn xuất bản bản nháp.</p>
          <label>
            Tên {label} trong bản nháp
            <input
              required
              maxLength={160}
              value={editing.title}
              onChange={(event) => setEditing({ ...editing, title: event.target.value })}
            />
          </label>
          {kind === 'topics' && row.status === 'DRAFT' ? (
            <label>
              Thứ tự chủ đề trong bản nháp
              <input
                type="number"
                min={1}
                max={10000}
                required
                value={editing.sortOrder}
                onChange={(event) =>
                  setEditing({ ...editing, sortOrder: Number(event.target.value) })
                }
              />
            </label>
          ) : (
            <p>
              Vị trí {row.sortOrder}
              {kind === 'units' && row.status === 'DRAFT'
                ? ' · dùng nút Lên/Xuống để đổi vị trí.'
                : ' · vị trí đã khóa.'}
            </p>
          )}
          <div className="actions">
            <button disabled={!dirty}>Lưu nháp {label}</button>
            <button type="button" onClick={() => setEditing(null)}>
              Đóng trình sửa
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

function movable(row: PathRow, kind: 'units' | 'levels') {
  if (row.status !== 'DRAFT' || row.publishedRevisionId) return false;
  return (
    kind === 'units' ||
    Boolean(
      row.draft &&
      row.draft.sortOrder === row.sortOrder &&
      (row.draft as Draft & { unitId?: string }).unitId === row.unitId,
    )
  );
}

export function PathMoveButtons({
  kind,
  rows,
  index,
  api,
  run,
  reload,
  editingLevel,
}: {
  kind: 'units' | 'levels';
  rows: PathRow[];
  index: number;
  api: Api;
  run: Run;
  reload: () => Promise<unknown>;
  editingLevel?: boolean;
}) {
  const row = rows[index];
  return (
    <div className="actions" aria-label={'Sắp xếp ' + row.title}>
      {(['up', 'down'] as const).map((direction) => {
        const neighbor = rows[index + (direction === 'up' ? -1 : 1)];
        const reason = editingLevel
          ? 'Đóng trình sửa bài học trước khi đổi thứ tự.'
          : !neighbor
            ? 'Đã ở đầu hoặc cuối danh sách.'
            : !movable(row, kind) || !movable(neighbor, kind)
              ? 'Chỉ đổi chỗ hai mục nháp liền kề và chưa đổi vị trí trong trình sửa.'
              : '';
        return (
          <button
            key={direction}
            type="button"
            disabled={Boolean(reason)}
            title={reason || undefined}
            aria-label={(direction === 'up' ? 'Lên ' : 'Xuống ') + row.title}
            onClick={() =>
              void run(async () => {
                if (!neighbor || reason) return;
                await api('/cms/' + kind + '/' + row.id + '/move-draft', {
                  direction,
                  neighborId: neighbor.id,
                  version: row.draft?.version ?? 1,
                  neighborVersion: neighbor.draft?.version ?? 1,
                });
                await reload();
              })
            }
          >
            {direction === 'up' ? 'Lên' : 'Xuống'}
          </button>
        );
      })}
    </div>
  );
}
