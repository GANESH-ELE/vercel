import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import { currentMember } from '@/lib/roles';
import AdminClient from '@/components/AdminClient';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Admin', robots: { index: false } };

export default async function AdminPage() {
  if (!(await getUser())) redirect('/sign-in');
  let member = null;
  try { member = await currentMember(); } catch { /* db unavailable */ }
  if (member?.role !== 'admin') {
    return (
      <div className="container py-20 text-center">
        <h1 className="text-2xl font-extrabold text-foreground">Admins only</h1>
        <p className="mt-2 text-muted-foreground">Your account does not have admin access.</p>
      </div>
    );
  }
  return <AdminClient />;
}
