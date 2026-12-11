import { useState } from 'react';
import { AlertCircle, Loader2, LogIn } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Field from '@/components/Field';
import { useAuth } from '@/auth';

export default function Login() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(username, password);
    } catch (err) {
      setError(err.status === 401 ? 'نام کاربری یا رمز عبور اشتباه است' : err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      {/* Form side */}
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-xl font-bold text-primary-foreground" aria-hidden="true">
              t
            </span>
            <div>
              <div dir="ltr" className="text-right text-xl font-bold tracking-tight">
                terasstudio
              </div>
              <div className="text-sm text-muted-foreground">پنل مدیریت رزرو شب یلدا</div>
            </div>
          </div>

          <h1 className="text-2xl font-bold">ورود به پنل</h1>
          <p className="mt-1 mb-6 text-sm text-muted-foreground">نام کاربری و رمز عبور خود را وارد کنید.</p>

          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            {error && (
              <div role="alert" className="flex items-center gap-2 rounded-lg bg-danger-soft px-3 py-2.5 text-sm text-red-800">
                <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                {error}
              </div>
            )}
            <Field id="username" label="نام کاربری">
              <Input id="username" autoComplete="username" autoFocus required value={username} onChange={(e) => setUsername(e.target.value)} dir="ltr" className="text-right" />
            </Field>
            <Field id="password" label="رمز عبور">
              <Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} dir="ltr" className="text-right" />
            </Field>
            <Button type="submit" size="lg" className="w-full" disabled={loading || !username || !password}>
              {loading ? <Loader2 className="animate-spin" aria-hidden="true" /> : <LogIn aria-hidden="true" />}
              ورود
            </Button>
          </form>
        </div>
      </div>

      {/* Picture side (desktop only) */}
      <div className="relative hidden overflow-hidden bg-sidebar lg:block">
        <div className="absolute -top-24 -start-24 size-96 rounded-full bg-primary/40 blur-3xl" />
        <div className="absolute -bottom-32 -end-16 size-[28rem] rounded-full bg-amber-500/20 blur-3xl" />
        <div className="relative flex h-full flex-col justify-end p-12 text-white">
          <p className="text-3xl leading-relaxed font-bold text-balance">بلندترین شب سال، کنار هم</p>
          <p className="mt-3 max-w-md text-slate-300">رزروها، رسیدها و ورود مهمان‌ها را از یک جا مدیریت کنید.</p>
        </div>
      </div>
    </div>
  );
}
