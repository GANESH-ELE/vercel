import AuthCard from '@/components/AuthCard';
import { isAuthConfigured } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Create account', robots: { index: false } };

export default function Page() {
  if (!isAuthConfigured()) return <p className="container py-20 text-center text-muted-foreground">Sign-up is not available right now.</p>;
  return <AuthCard mode="sign-up" />;
}
