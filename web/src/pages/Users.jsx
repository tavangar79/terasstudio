// Panel users: admin (everything) and door (only check-in).
import { useEffect, useState } from 'react';
import { KeyRound, Loader2, Trash2, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import PageHeader from '@/components/PageHeader';
import Field from '@/components/Field';
import ConfirmButton from '@/components/ConfirmButton';
import Loading from '@/components/Loading';
import { api } from '@/api';
import { useAuth } from '@/auth';

const ROLES = [
  { value: 'admin', label: 'مدیر', hint: 'همه امکانات' },
  { value: 'door', label: 'درب ورودی', hint: 'فقط اسکن و ثبت ورود' },
];

function RoleSelect({ value, onChange, id }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {ROLES.map((r) => (
          <SelectItem key={r.value} value={r.value}>
            {r.label} — <span className="text-muted-foreground">{r.hint}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default function Users() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState(null);
  const [form, setForm] = useState({ username: '', password: '', role: 'door' });
  const [adding, setAdding] = useState(false);
  const [passwordFor, setPasswordFor] = useState(null);

  const load = () => api.get('/api/users').then(setUsers);
  useEffect(() => {
    load();
  }, []);

  async function run(promise, ok) {
    try {
      await promise;
      toast.success(ok);
      load();
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    }
  }

  async function add(e) {
    e.preventDefault();
    setAdding(true);
    if (await run(api.post('/api/users', form), `کاربر ${form.username} ساخته شد`)) setForm({ username: '', password: '', role: 'door' });
    setAdding(false);
  }

  if (!users) return <Loading />;

  return (
    <>
      <PageHeader title="کاربران" description="هر نفر پشت درب ورودی یک کاربر «درب ورودی» داشته باشد تا معلوم باشد چه کسی ورود را ثبت کرده." />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>کاربر جدید</CardTitle>
            <CardDescription>نام کاربری و رمز را به همکارتان بدهید.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={add} className="space-y-4">
              <Field id="new-username" label="نام کاربری">
                <Input id="new-username" dir="ltr" autoComplete="off" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
              </Field>
              <Field id="new-password" label="رمز عبور">
                <Input id="new-password" type="password" dir="ltr" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
              </Field>
              <Field id="new-role" label="نقش">
                <RoleSelect id="new-role" value={form.role} onChange={(role) => setForm({ ...form, role })} />
              </Field>
              <Button type="submit" className="w-full" disabled={adding || !form.username || !form.password}>
                {adding ? <Loader2 className="animate-spin" /> : <UserPlus aria-hidden="true" />}
                افزودن کاربر
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-3 lg:col-span-2">
          {users.map((u) => (
            <div key={u._id} className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted font-bold uppercase" aria-hidden="true">
                {u.username[0]}
              </span>
              <div className="min-w-32 flex-1">
                <div dir="ltr" className="text-right font-medium">
                  {u.username}
                </div>
                {String(u._id) === String(me.id) && <div className="text-xs text-muted-foreground">شما</div>}
              </div>
              <div className="w-full sm:w-56">
                <RoleSelect value={u.role} onChange={(role) => run(api.put(`/api/users/${u._id}`, { role }), 'نقش تغییر کرد')} />
              </div>
              <Button variant="outline" size="icon" onClick={() => setPasswordFor(u)} aria-label={`تغییر رمز ${u.username}`}>
                <KeyRound />
              </Button>
              <ConfirmButton
                variant="outline"
                size="icon"
                className="text-destructive hover:text-destructive"
                aria-label={`حذف ${u.username}`}
                disabled={String(u._id) === String(me.id)}
                title={`کاربر ${u.username} حذف شود؟`}
                confirmText="حذف"
                onConfirm={() => run(api.delete(`/api/users/${u._id}`), 'کاربر حذف شد')}
              >
                <Trash2 />
              </ConfirmButton>
            </div>
          ))}
        </div>
      </div>

      <PasswordDialog user={passwordFor} onClose={() => setPasswordFor(null)} onSave={(password) => run(api.put(`/api/users/${passwordFor._id}`, { password }), 'رمز تغییر کرد')} />
    </>
  );
}

function PasswordDialog({ user, onClose, onSave }) {
  const [password, setPassword] = useState('');
  useEffect(() => setPassword(''), [user]);

  return (
    <Dialog open={!!user} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>رمز جدید برای {user?.username}</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (await onSave(password)) onClose();
          }}
          className="space-y-4"
        >
          <Field id="pw" label="رمز جدید">
            <Input id="pw" type="password" dir="ltr" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              انصراف
            </Button>
            <Button type="submit" disabled={!password}>
              ذخیره
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
