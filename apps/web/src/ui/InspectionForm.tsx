import { api, field } from '../http';
import { ActionForm, Select, Textarea } from './forms';

export function InspectionForm({ path, onDone }: { path: string; onDone: () => void }) {
  return (
    <ActionForm
      onSave={async (f) => {
        await api(path, {
          method: 'POST',
          body: { result: field(f, 'result'), reason: field(f, 'reason') },
        });
        onDone();
      }}
      reset
    >
      <Select label="Kết quả kiểm tra" name="result">
        <option value="OK">Đã kiểm tra</option>
        <option value="FOLLOW_UP">Cần giải trình / xử lý tiếp</option>
      </Select>
      <Textarea
        label="Nội dung kiểm tra, minh chứng hoặc yêu cầu giải trình"
        name="reason"
        required
        minLength={5}
        maxLength={2000}
      />
      <button className="button secondary">Ghi nhận kiểm tra</button>
    </ActionForm>
  );
}
