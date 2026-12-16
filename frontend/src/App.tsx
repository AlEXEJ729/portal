import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';

type Post = {
  id: number;
  title: string;
  content: string;
  createdAt: string;
  author: { email: string };
};

type Session = { accessToken: string; user: { email: string; role: string } };

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '');
const apiUrl = (path: string) => `${API_URL}${path}`;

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
        {session ? (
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

function HomePage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(apiUrl('/posts'))
      .then(async (response) => {
        if (!response.ok) throw new Error(await responseError(response));
        return response.json() as Promise<Post[]>;
      })
      .then(setPosts)
      .catch((reason: Error) => setError(reason.message))
      .finally(() => setLoading(false));
  }, []);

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
          <span className="post-count">{posts.length.toString().padStart(2, '0')} записей</span>
        </div>
        {loading && <div className="notice">Загружаем публикации…</div>}
        {error && <div className="notice error">{error}. Проверьте, что сервер запущен.</div>}
        {!loading && !error && posts.length === 0 && (
          <div className="empty-state"><span className="empty-mark">т.</span><h3>Здесь начинается история</h3><p>Новые публикации скоро появятся.</p></div>
        )}
        <div className="post-grid">
          {posts.map((post, index) => (
            <article className="post-card" key={post.id}>
              <div className="card-meta"><span className="card-number">№ {String(index + 1).padStart(2, '0')}</span><time>{new Date(post.createdAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}</time></div>
              <h3>{post.title}</h3>
              <p>{post.content}</p>
              <div className="card-author"><span className="author-dot" /> {post.author.email}</div>
            </article>
          ))}
        </div>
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
      const response = await fetch(apiUrl('/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadPosts = useCallback(async () => {
    const response = await fetch(apiUrl('/posts'));
    if (!response.ok) throw new Error(await responseError(response));
    setPosts(await response.json() as Post[]);
  }, []);

  useEffect(() => {
    if (!session) {
      navigate('/login');
      return;
    }
    loadPosts().catch((reason: Error) => setError(reason.message));
  }, [session, navigate, loadPosts]);

  if (!session) return null;
  const token = session.accessToken;

  async function createPost(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch(apiUrl(editingId === null ? '/posts' : `/posts/${editingId}`), {
        method: editingId === null ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title, content }),
      });
      if (!response.ok) throw new Error(await responseError(response));
      setTitle('');
      setContent('');
      setEditingId(null);
      await loadPosts();
      setMessage(editingId === null ? 'Публикация добавлена' : 'Изменения сохранены');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось добавить публикацию');
    } finally {
      setBusy(false);
    }
  }

  async function deletePost(id: number) {
    setError('');
    setMessage('');
    try {
      const response = await fetch(apiUrl(`/posts/${id}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error(await responseError(response));
      if (editingId === id) {
        setEditingId(null);
        setTitle('');
        setContent('');
      }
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
        </section>
      </div>
    </main>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null>(() => {
    const saved = localStorage.getItem('portal-session');
    if (!saved) return null;
    try {
      return JSON.parse(saved) as Session;
    } catch {
      localStorage.removeItem('portal-session');
      return null;
    }
  });

  function login(nextSession: Session) {
    localStorage.setItem('portal-session', JSON.stringify(nextSession));
    setSession(nextSession);
  }

  function logout() {
    localStorage.removeItem('portal-session');
    setSession(null);
  }

  return <><Header session={session} onLogout={logout} /><Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/login" element={session ? <Navigate to="/admin" replace /> : <LoginPage onLogin={login} />} />
    <Route path="/admin" element={<AdminPage session={session} />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></>;
}
