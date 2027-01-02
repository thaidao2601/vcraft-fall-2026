import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link, matchPath, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { labels, type Role } from '@vcraft/contracts';
import { useAuth } from '../features/identity/Auth';
import { ErrorBox } from './forms';

type Links = readonly (readonly [string, string])[];
const publicLinks = [
  ['/', 'Trang chủ'],
  ['/san-pham', 'Sản phẩm'],
  ['/xuong', 'Các xưởng'],
  ['/ban-do', 'Bản đồ'],
  ['/tin-tuc', 'Chuyện trong làng'],
] as const;

// Mục đầu tiên cũng là trang đích của /khong-gian cho từng vai trò.
const workspaceLinks = {
  BUYER: [
    ['/khong-gian/yeu-cau', 'Yêu cầu của tôi'],
    ['/yeu-cau/moi', 'Tạo yêu cầu'],
    ['/khong-gian/don-hang', 'Đơn hàng'],
  ],
  ARTISAN: [
    ['/khong-gian/ho-so', 'Hồ sơ xưởng'],
    ['/khong-gian/san-pham', 'Sản phẩm'],
    ['/khong-gian/yeu-cau', 'Yêu cầu báo giá'],
    ['/khong-gian/don-hang', 'Phần việc'],
    ['/khong-gian/lo', 'Lô & nhật ký'],
  ],
  ADMIN: [
    ['/khong-gian/duyet', 'Duyệt hồ sơ'],
    ['/khong-gian/san-pham', 'Kiểm tra sản phẩm'],
    ['/khong-gian/yeu-cau', 'Yêu cầu'],
    ['/khong-gian/don-hang', 'Giám sát đơn'],
    ['/khong-gian/lo', 'Kiểm tra lô'],
    ['/khong-gian/huy', 'Yêu cầu hủy'],
    ['/khong-gian/tin', 'Tin cộng đồng'],
    ['/khong-gian/lich-su', 'Lịch sử'],
  ],
} as const satisfies Record<Role, Links>;

function Brand() {
  return (
    <NavLink to="/" className="brand" aria-label="vCraft trang chủ">
      <img src="/binh-gom.svg" width="38" height="42" alt="" />
      <span>
        vCraft<small>Bát Tràng</small>
      </span>
    </NavLink>
  );
}

function Menu({ links, current }: { links: Links; current?: string }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  useEffect(() => setOpen(false), [location]);
  const id = current ? 'workspace-menu' : 'site-menu';
  const label = current ? 'Điều hướng không gian' : 'Điều hướng chính';
  const toggleText = current && (open ? 'Đóng menu' : current);

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key === 'Escape' && open) {
      setOpen(false);
      toggle.current?.focus();
    }
  }
  return (
    <>
      <button
        ref={toggle}
        className="menu-toggle"
        aria-label={toggleText ? `${label}, ${toggleText}` : label}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        onKeyDown={closeOnEscape}
      >
        {toggleText}
        <svg
          aria-hidden="true"
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            d={current ? 'm6 9 6 6 6-6' : open ? 'M5 5l14 14M19 5 5 19' : 'M3 5h18M3 12h18M3 19h18'}
          />
        </svg>
      </button>
      <nav id={id} aria-label={label} onKeyDown={closeOnEscape}>
        {links.map(([to, text]) => (
          <NavLink key={to} to={to}>
            {text}
          </NavLink>
        ))}
      </nav>
    </>
  );
}

function Account() {
  const { actor, logout, loading } = useAuth();
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  async function signOut() {
    setError(null);
    setBusy(true);
    try {
      await logout();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  if (loading)
    return (
      <span role="status" className="muted">
        Đang tải…
      </span>
    );
  return (
    <>
      <div className="account-nav">
        <NavLink className="button small" to={actor ? '/khong-gian' : '/dang-nhap'}>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21a8 8 0 0 1 16 0" />
          </svg>
          {actor ? labels[actor.role] : 'Đăng nhập'}
        </NavLink>
        {actor && (
          <button
            className="sign-out"
            onClick={signOut}
            disabled={busy}
            title="Đăng xuất"
            aria-label="Đăng xuất"
          >
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M10 4H4v16h6M9 12h12m-5-5 5 5-5 5" />
            </svg>
            <span>{busy ? 'Đang thoát…' : 'Đăng xuất'}</span>
          </button>
        )}
      </div>
      <ErrorBox error={error} />
    </>
  );
}

export function Layout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <>
      <a href="#noi-dung" className="skip-link">
        Đến nội dung chính
      </a>
      <header className="site-header">
        <Brand />
        <Menu links={publicLinks} />
        <Account />
      </header>
      <main id="noi-dung" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="site-footer">
        <Brand />
        <div>
          <p>Triển lãm số làng gốm Bát Tràng</p>
          <small>Thông tin xưởng, hình ảnh và chứng nhận mẫu chỉ dùng để minh họa.</small>
        </div>
        <nav aria-label="Liên kết cuối trang">
          <Link to="/xuong">Các xưởng</Link>
          <Link to="/ban-do">Bản đồ</Link>
          <Link to="/tin-tuc">Chuyện trong làng</Link>
        </nav>
      </footer>
    </>
  );
}

export function WorkspaceLayout() {
  const { actor } = useAuth();
  const { pathname } = useLocation();
  if (!actor) return null;
  const links = workspaceLinks[actor.role];
  const current = links.find(([to]) => matchPath(to, pathname));
  if (!current) return <Navigate to={links[0][0]} replace />;
  return (
    <div className="workspace">
      <aside className="workspace-nav">
        <strong>{actor.name}</strong>
        <small>{labels[actor.role]}</small>
        <Menu current={current[1]} links={links} />
      </aside>
      <div className="workspace-content">
        <Outlet />
      </div>
    </div>
  );
}
