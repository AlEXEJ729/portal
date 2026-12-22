import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';

type Post = {
  id: number;
  title: string;
  content: string;
  createdAt: string;
};

type Session = { user: { id: number; email: string; role: string } };
type Pagination = { page: number; limit: number; total: number; totalPages: number };
type PostsResponse = { items: Post[]; pagination: Pagination };

function isPost(value: unknown): value is Post {
  if (!value || typeof value !== 'object') return false;
  const post = value as Record<string, unknown>;
  return (
    typeof post.id === 'number' &&
    typeof post.title === 'string' &&
    typeof post.content === 'string' &&
    typeof post.createdAt === 'string'
  );
}

function parsePostsResponse(value: unknown, page: number, limit: number): PostsResponse {
  if (Array.isArray(value)) {
    const items = value.filter(isPost);
    if (items.length !== value.length) {
      throw new Error('Сервер вернул некорректный список публикаций');
    }
    return {
      items,
      pagination: { page, limit, total: items.length, totalPages: items.length > 0 ? 1 : 0 },
    };
  }

  if (!value || typeof value !== 'object') {
    throw new Error('Сервер вернул некорректный список публикаций');
  }

  const response = value as Record<string, unknown>;
  const rawItems = response.items;
  const pagination = response.pagination;
  if (
    !Array.isArray(rawItems) ||
    !pagination ||
    typeof pagination !== 'object'
  ) {
    throw new Error('Сервер вернул некорректный список публикаций');
  }

  const items = rawItems.filter(isPost);
  if (items.length !== rawItems.length) {
    throw new Error('Сервер вернул некорректный список публикаций');
  }

  const pageInfo = pagination as Record<string, unknown>;
  if (
    typeof pageInfo.page !== 'number' ||
    typeof pageInfo.limit !== 'number' ||
    typeof pageInfo.total !== 'number' ||
    typeof pageInfo.totalPages !== 'number' ||
    !Number.isInteger(pageInfo.page) ||
    pageInfo.page < 1 ||
    !Number.isInteger(pageInfo.limit) ||
    pageInfo.limit < 1 ||
    !Number.isInteger(pageInfo.total) ||
    pageInfo.total < 0 ||
    !Number.isInteger(pageInfo.totalPages) ||
    pageInfo.totalPages < 0
  ) {
    throw new Error('Сервер вернул некорректную пагинацию публикаций');
  }

  return {
    items,
    pagination: {
      page: pageInfo.page,
      limit: pageInfo.limit,
      total: pageInfo.total,
      totalPages: pageInfo.totalPages,
    },
  };
}

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '');
const API_URL = configuredApiUrl || (import.meta.env.DEV ? 'http://localhost:3000' : '');
const PAGE_SIZE = 10;

async function apiFetch(path: string, init?: RequestInit) {
  if (!API_URL) {
    throw new Error('API не настроен. Укажите production-переменную VITE_API_URL в настройках Vercel.');
  }
  if (import.meta.env.PROD && !API_URL.startsWith('https://')) {
    throw new Error('Production API должен использовать HTTPS. Проверьте VITE_API_URL в настройках Vercel.');
  }
  return fetch(`${API_URL}${path}`, init);
}

async function responseError(response: Response) {
  try {
    const body = await response.json();
    return Array.isArray(body.message) ? body.message.join(', ') : body.message || 'Что-то пошло не так';
  } catch {
    return 'Не удалось связаться с сервером';
  }
}

function Header({ session, onLogout }: { session: Session | null; onLogout: () => void }) {
  return (
    <header className="topbar">
      <Link to="/" className="brand" aria-label="Точка — главная">
        <span className="brand-mark">т.</span>
        <span>точка</span>
      </Link>
      <nav className="nav-links">
        <Link to="/">Публикации</Link>
        {session?.user.role === 'ADMIN' ? (
          <>
            <Link to="/admin">Админка</Link>
            <button className="nav-action" onClick={onLogout}>Выйти</button>
          </>
        ) : (
          <Link className="login-link" to="/login">Войти <span aria-hidden="true">↗</span></Link>
        )}
      </nav>
    </header>
  );
}

function PaginationControls({
  pagination,
  onPageChange,
}: {
  pagination: Pagination | null;
  onPageChange: (page: number) => void;
}) {
  if (!pagination || pagination.totalPages < 2) return null;
  return (
    <div className="pagination-controls" aria-label="Страницы публикаций">
      <button className="cancel-button" disabled={pagination.page <= 1} onClick={() => onPageChange(pagination.page - 1)}>
        ← Назад
      </button>
      <span>{pagination.page} / {pagination.totalPages}</span>
      <button className="cancel-button" disabled={pagination.page >= pagination.totalPages} onClick={() => onPageChange(pagination.page + 1)}>
        Далее →
      </button>
    </div>
  );
}

function HomePage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    apiFetch(`/posts?page=${page}&limit=${PAGE_SIZE}`)
      .then(async (response) => {
        if (!response.ok) throw new Error(await responseError(response));
        return parsePostsResponse(await response.json(), page, PAGE_SIZE);
      })
      .then((result) => {
        setPosts(result.items);
        setPagination(result.pagination);
      })
      .catch((reason: Error) => setError(reason.message))
      .finally(() => setLoading(false));
  }, [page]);

  return (
    <main>
      <section className="hero">
        <div className="eyebrow"><span className="eyebrow-dot" /> ИСТОРИИ, КОТОРЫЕ ИМЕЮТ ЗНАЧЕНИЕ</div>
        <h1>Идеи обретают<br /><em>свою точку.</em></h1>
        <p>Пространство для мыслей, открытий и важных историй.</p>
        <a className="scroll-cue" href="#publications">Читать публикации <span>↓</span></a>
        <div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" />
        <span className="hero-stamp">ТВОЯ<br />ТОЧКА<br />ОТСЧЁТА</span>
      </section>
      <section className="feed section-wrap" id="publications">
        <div className="section-heading">
          <div><span className="eyebrow muted">ЖУРНАЛ · ОБНОВЛЯЕТСЯ РЕДАКЦИЕЙ</span><h2>Последние публикации</h2></div>
          <span className="post-count">{(pagination?.total ?? 0).toString().padStart(2, '0')} записей</span>
        </div>
        {loading && <div className="notice">Загружаем публикации…</div>}
        {error && <div className="notice error">{error}</div>}
        {!loading && !error && posts.length === 0 && (
          <div className="empty-state"><span className="empty-mark">т.</span><h3>Здесь начинается история</h3><p>Новые публикации скоро появятся.</p></div>
        )}
        <div className="post-grid">
          {posts.map((post, index) => (
            <article className="post-card" key={post.id}>
              <div className="card-meta"><span className="card-number">№ {String(index + 1).padStart(2, '0')}</span><time>{new Date(post.createdAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}</time></div>
              <h3>{post.title}</h3>
              <p>{post.content}</p>
              <div className="card-author"><span className="author-dot" /> Редакция</div>
            </article>
          ))}
        </div>
        <PaginationControls pagination={pagination} onPageChange={setPage} />
      </section>
      <footer><Link to="/" className="brand"><span className="brand-mark">т.</span><span>точка</span></Link><span>Место для хороших мыслей.</span><span>© {new Date().getFullYear()}</span></footer>
    </main>
  );
}

function LoginPage({ onLogin }: { onLogin: (session: Session) => void }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const response = await apiFetch('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok) throw new Error(await responseError(response));
      const session = await response.json() as Session;
      onLogin(session);
      navigate('/admin');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось войти');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-aside"><span className="eyebrow">ПРОСТРАНСТВО РЕДАКЦИИ</span><h1>Слово<br />за вами.</h1><p>Публикуйте идеи и делитесь историями.</p><span className="aside-sign">т.</span></section>
      <section className="auth-panel">
        <Link to="/" className="back-link">← На главную</Link>
        <div className="auth-form-wrap"><span className="eyebrow muted">АДМИНИСТРАТИВНЫЙ ДОСТУП</span><h2>С возвращением</h2><p className="form-intro">Войдите, чтобы управлять публикациями.</p>
          <form onSubmit={submit}>
            <label htmlFor="email">Электронная почта</label>
            <input id="email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
            <label htmlFor="password">Пароль</label>
            <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Введите пароль" />
            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="primary-button" disabled={busy}>{busy ? 'Входим…' : 'Войти в аккаунт'} <span>↗</span></button>
          </form>
        </div>
        <span className="auth-foot">ТОЧКА · РЕДАКЦИЯ</span>
      </section>
    </main>
  );
}

function AdminPage({ session }: { session: Session | null }) {
  const navigate = useNavigate();
  const [posts, setPosts] = useState<Post[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [page, setPage] = useState(1);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadPosts = useCallback(async () => {
    const response = await apiFetch(`/posts?page=${page}&limit=${PAGE_SIZE}`, { credentials: 'include' });
    if (!response.ok) throw new Error(await responseError(response));
    const result = parsePostsResponse(await response.json(), page, PAGE_SIZE);
    setPosts(result.items);
    setPagination(result.pagination);
  }, [page]);

  useEffect(() => {
    if (!session) {
      navigate('/login');
      return;
    }
    loadPosts().catch((reason: Error) => setError(reason.message));
  }, [session, navigate, loadPosts]);

  if (!session) return null;
  async function createPost(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await apiFetch(editingId === null ? '/posts' : `/posts/${editingId}`, {
        method: editingId === null ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ title, content }),
      });
      if (!response.ok) throw new Error(await responseError(response));
      setTitle('');
      setContent('');
      setEditingId(null);
      setPage(1);
      await loadPosts();
      setMessage(editingId === null ? 'Публикация добавлена' : 'Изменения сохранены');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось добавить публикацию');
    } finally {
      setBusy(false);
    }
  }

  async function deletePost(id: number) {
    if (!window.confirm('Удалить эту публикацию? Это действие нельзя отменить.')) return;
    setError('');
    setMessage('');
    try {
      const response = await apiFetch(`/posts/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (!response.ok) throw new Error(await responseError(response));
      if (editingId === id) {
        setEditingId(null);
        setTitle('');
        setContent('');
      }
      setPage(1);
      await loadPosts();
      setMessage('Публикация удалена');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось удалить публикацию');
    }
  }

  return (
    <main className="admin-page">
      <div className="admin-top"><div><span className="eyebrow muted">РАБОЧЕЕ ПРОСТРАНСТВО</span><h1>Админ-панель</h1></div><Link className="text-link" to="/">← На сайт</Link></div>
      <div className="admin-grid">
        <section className="editor-panel">
          <span className="eyebrow muted">{editingId === null ? 'НОВАЯ ПУБЛИКАЦИЯ' : 'РЕДАКТИРОВАНИЕ'}</span><h2>{editingId === null ? 'Добавить историю' : 'Изменить публикацию'}</h2>
          <form onSubmit={createPost}>
            <label htmlFor="post-title">Заголовок</label><input id="post-title" required maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="О чём эта история?" />
            <label htmlFor="post-content">Текст публикации</label><textarea id="post-content" required maxLength={10000} rows={7} value={content} onChange={(event) => setContent(event.target.value)} placeholder="Поделитесь своей мыслью…" />
            {error && <div className="form-error" role="alert">{error}</div>}
            {message && <div className="form-success" role="status">{message}</div>}
            <div className="editor-actions"><button className="primary-button" disabled={busy}>{busy ? 'Сохраняем…' : editingId === null ? 'Опубликовать' : 'Сохранить изменения'} <span>↗</span></button>{editingId !== null && <button className="cancel-button" type="button" onClick={() => { setEditingId(null); setTitle(''); setContent(''); }}>Отмена</button>}</div>
          </form>
        </section>
        <section className="manage-panel">
          <div className="manage-heading"><div><span className="eyebrow muted">АРХИВ</span><h2>Публикации</h2></div><span className="post-count">{posts.length.toString().padStart(2, '0')}</span></div>
          {posts.length === 0 ? <p className="quiet">Публикаций пока нет.</p> : <div className="manage-list">{posts.map((post) => (
            <article className="manage-item" key={post.id}><div><h3>{post.title}</h3><p>{new Date(post.createdAt).toLocaleDateString('ru-RU')} · {post.content.slice(0, 76)}{post.content.length > 76 ? '…' : ''}</p></div><div className="item-actions"><button className="edit-button" onClick={() => { setEditingId(post.id); setTitle(post.title); setContent(post.content); setMessage(''); setError(''); }}>Изменить</button><button className="delete-button" onClick={() => deletePost(post.id)} aria-label={`Удалить: ${post.title}`} title="Удалить публикацию">×</button></div></article>
          ))}</div>}
          <PaginationControls pagination={pagination} onPageChange={setPage} />
        </section>
      </div>
    </main>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.removeItem('portal-session');
    } catch (reason) {
      console.warn('Не удалось удалить сохранённую ранее сессию из браузера.', reason);
    }
    apiFetch('/auth/me', { credentials: 'include' })
      .then(async (response) => {
        if (!response.ok) return null;
        return await response.json() as Session;
      })
      .then(setSession)
      .catch(() => setSession(null))
      .finally(() => setAuthChecked(true));
  }, []);

  function login(nextSession: Session) {
    setSession(nextSession);
  }

  async function logout() {
    try {
      const response = await apiFetch('/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      if (!response.ok) throw new Error(await responseError(response));
      setSession(null);
    } catch (reason) {
      console.error('Не удалось завершить сеанс на сервере.', reason);
    }
  }

  return <><Header session={session} onLogout={logout} /><Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/login" element={session ? <Navigate to="/admin" replace /> : <LoginPage onLogin={login} />} />
    <Route path="/admin" element={!authChecked ? <div className="notice">Проверяем сессию…</div> : session?.user.role === 'ADMIN' ? <AdminPage session={session} /> : <Navigate to="/login" replace />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></>;
}
