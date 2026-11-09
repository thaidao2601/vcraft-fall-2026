import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Actor } from '@vcraft/contracts';
import { api, field } from '../../http';
import { Link, Navigate, Outlet, useNavigate, useSearchParams } from 'react-router-dom';
import { ActionForm, Input, Select, ErrorBox, Loading } from '../../ui/forms';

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
        setActor,
        async logout() {
          await api('/api/auth/logout', { method: 'POST' });
          setActor(null);
          await api('/api/auth/session');
        },
      }}
    >
      {error && (
        <div className="connection-error">
          <ErrorBox error={error} />
        </div>
      )}
      {children}
    </Auth.Provider>
  );
}
export function AuthPage() {
  const { actor, loading, setActor } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [register, setRegister] = useState(params.get('dang-ky') === '1');
  if (loading) return <Loading />;
  if (actor) return <Navigate to="/khong-gian" replace />;
  return (
    <div className="auth-shell">
      <aside className="auth-story">
        <span className="eyebrow">vCraft · BÁT TRÀNG</span>
        <h1>
          Mỗi bàn tay,
          <br />
          một câu chuyện.
        </h1>
        <p>Kết nối với những người giữ lửa nghề. Theo dấu một sản phẩm, từ đất đến tay bạn.</p>
        <div className="pottery-mark" aria-hidden="true">
          ◒
        </div>
      </aside>
      <section className="auth-panel">
        <span className="eyebrow">CHÀO MỪNG BẠN</span>
        <h2>{register ? 'Bắt đầu cùng vCraft' : 'Trở lại làng nghề'}</h2>
        <p className="muted">
          {register
            ? 'Tài khoản xưởng cần BQL duyệt hồ sơ trước khi hoạt động.'
            : 'Đăng nhập để theo dõi những câu chuyện và phần việc của bạn.'}
        </p>
        <ActionForm
          key={String(register)}
          onSave={async (f) => {
            const result = await api<Session>(`/api/auth/${register ? 'register' : 'login'}`, {
              method: 'POST',
              body: {
                email: field(f, 'email'),
                password: field(f, 'password'),
                ...(register ? { name: field(f, 'name'), role: field(f, 'role') } : {}),
              },
            });
            setActor(result.actor);
            navigate('/khong-gian');
          }}
        >
          {register && (
            <>
              <Input
                name="name"
                label="Tên của bạn"
                required
                minLength={2}
                maxLength={160}
                autoComplete="name"
              />
              <Select
                name="role"
                label="Bạn tham gia với vai trò"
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
            required
          />
          <button className="button full">{register ? 'Tạo tài khoản' : 'Đăng nhập'}</button>
        </ActionForm>
        <button
          type="button"
          className="text-button auth-switch"
          onClick={() => setRegister(!register)}
        >
          {register ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký'}
        </button>
        <Link className="muted back-link" to="/">
          ← Trở về triển lãm
        </Link>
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
