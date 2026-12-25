'use client';

import { SignIn, SignUp } from '@clerk/nextjs';
import { useTheme } from 'next-themes';
import { dark } from '@clerk/ui/themes';
import { Lock } from 'lucide-react';

const variables = { colorPrimary: '#2563EB', borderRadius: '0.75rem', fontFamily: 'Inter, sans-serif' };

// Clerk's own <SignIn/> / <SignUp/> cards, themed for light / dark mode.
export default function AuthCard({ mode = 'sign-in' }) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const appearance = isDark ? { theme: dark, variables, captcha: { theme: 'dark' } } : { variables };
  return (
    <div className="container grid min-h-[70vh] items-center gap-10 py-10 lg:grid-cols-2">
      <div className="hidden lg:block">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-primary"><Lock className="h-6 w-6" /></span>
        <h1 className="mt-4 text-3xl font-extrabold text-foreground">Customer account</h1>
        <p className="mt-3 max-w-md text-muted-foreground">
          Create a free account to request trade prices. Our team approves new accounts — once approved, prices appear on every product.
        </p>
      </div>
      <div className="flex justify-center">
        {mode === 'sign-up'
          ? <SignUp routing="path" path="/sign-up" signInUrl="/sign-in" appearance={appearance} />
          : <SignIn routing="path" path="/sign-in" signUpUrl="/sign-up" withSignUp appearance={appearance} />}
      </div>
    </div>
  );
}
