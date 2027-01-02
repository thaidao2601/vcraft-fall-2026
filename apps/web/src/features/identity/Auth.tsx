import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { loginInput, registerInput, type Actor } from '@vcraft/contracts';
import { api, ApiError, field, FieldErrors } from '../../http';
import { Link, Navigate, Outlet, useSearchParams } from 'react-router-dom';
import { ActionForm, Input, Select, ErrorBox, Loading, invalidFields } from '../../ui/forms';

interface Session {
  actor: Actor | null;
}
const Auth = createContext<{
  actor: Actor | null;
  loading: boolean;
  setActor: (a: Actor | null) => void;
  logout: () => Promise<void>;
}>({ actor: null, loading: true, setActor() {}, async logout() {} });
export const useAuth = () => useContext(Auth);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [actor, setActor] = useState<Actor | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    api<Session>('/api/auth/session')
      .then((s) => setActor(s.actor))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  return (
    <Auth.Provider
      value={{
        actor,
        loading,
        setActor(user) {
          setActor(user);
          setError('');
        },
        async logout() {
          await api('/api/auth/logout', { method: 'POST' });
          setActor(null);
        },
      }}
    >
      {error && (
        <div className="connection-error">
          <ErrorBox error={error} />
          <button className="button secondary" onClick={() => window.location.reload()}>
            Tải lại trang
          </button>
        </div>
      )}
      {children}
    </Auth.Provider>
  );
}

export function AuthPage() {
  const { actor, loading, setActor } = useAuth();
  const [params] = useSearchParams();
  const register = params.get('dang-ky') === '1';
  const messages = {
    name: 'Nhập họ tên từ 2 đến 160 ký tự.',
    role: 'Chọn khách hàng hoặc đại diện xưởng.',
    email: 'Nhập email hợp lệ, ví dụ ten@vidu.vn.',
    password: register ? 'Nhập mật khẩu từ 10 đến 128 ký tự.' : 'Nhập mật khẩu của bạn.',
  };

  async function authenticate(form: FormData) {
    const input = (register ? registerInput : loginInput).safeParse({
      name: field(form, 'name'),
      role: field(form, 'role'),
      email: field(form, 'email').trim(),
      password: field(form, 'password'),
    });
    if (!input.success)
      throw invalidFields(
        input.error.issues.map((issue) => String(issue.path[0])),
        messages,
      );
    try {
      const result = await api<Session>(register ? '/api/auth/register' : '/api/auth/login', {
        method: 'POST',
        body: input.data,
      });
      if (!result.actor) throw new Error('Không xác định được tài khoản. Vui lòng thử lại.');
      setActor(result.actor);
    } catch (error) {
      if (register && error instanceof ApiError && error.code === 'CONFLICT') {
        throw new FieldErrors({
          email: 'Email đã được đăng ký. Hãy đăng nhập hoặc dùng email khác.',
        });
      }
      throw error;
    }
  }

  if (loading) return <Loading>Đang kiểm tra phiên đăng nhập…</Loading>;
  if (actor) return <Navigate to="/khong-gian" replace />;
  return (
    <div className="auth-shell">
      <aside className="auth-story">
        <h2>
          Mỗi bàn tay,
          <br />
          một câu chuyện.
        </h2>
        <p>Gặp gỡ những người làm gốm Bát Tràng qua từng dáng bình, nét vẽ và màu men.</p>
      </aside>
      <section className="auth-panel">
        <h1>{register ? 'Tạo tài khoản' : 'Đăng nhập'}</h1>
        <p className="auth-switch">
          {register ? 'Đã có tài khoản? ' : 'Chưa có tài khoản? '}
          <Link className="text-link" to={register ? '/dang-nhap' : '/dang-nhap?dang-ky=1'}>
            {register ? 'Đăng nhập' : 'Đăng ký'}
          </Link>
        </p>
        <ActionForm
          key={String(register)}
          fieldMessages={messages}
          busyLabel={register ? 'Đang tạo tài khoản…' : 'Đang đăng nhập…'}
          onSave={authenticate}
        >
          {register && (
            <>
              <Input
                name="name"
                label="Họ và tên"
                required
                minLength={2}
                maxLength={160}
                autoComplete="name"
              />
              <Select
                name="role"
                label="Vai trò"
                required
                defaultValue={params.get('loai') === 'xuong' ? 'ARTISAN' : 'BUYER'}
              >
                <option value="BUYER">Khách hàng</option>
                <option value="ARTISAN">Đại diện xưởng</option>
              </Select>
            </>
          )}
          <Input name="email" label="Email" type="email" autoComplete="email" required />
          <Input
            name="password"
            label="Mật khẩu"
            type="password"
            autoComplete={register ? 'new-password' : 'current-password'}
            minLength={register ? 10 : 1}
            maxLength={128}
            hint={register ? 'Dùng từ 10 đến 128 ký tự.' : undefined}
            required
          />
          <button className="button full">{register ? 'Tạo tài khoản' : 'Đăng nhập'}</button>
        </ActionForm>
        {register && (
          <p className="muted">
            Đại diện xưởng cần gửi hồ sơ và được Ban quản lý duyệt trước khi đăng sản phẩm hoặc chào
            giá.
          </p>
        )}
      </section>
    </div>
  );
}
export function RequireAuth() {
  const { actor, loading } = useAuth();
  return loading ? (
    <Loading />
  ) : actor ? (
    <Outlet key={actor.id} />
  ) : (
    <Navigate to="/dang-nhap" replace />
  );
}
