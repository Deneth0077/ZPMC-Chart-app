import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { UserRole } from '@/types';

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email', placeholder: 'admin@zpmc.lk' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const email = credentials.email.toLowerCase().trim();
        const password = credentials.password;

        // Mock users for demonstration
        if (email === 'superadmin@zpmc.lk' && password === 'superadmin123') {
          return {
            id: 'sa1',
            name: 'ZPMC Super Admin',
            email: 'superadmin@zpmc.lk',
            role: 'Super Admin' as UserRole,
          };
        } else if (email === 'admin@zpmc.lk' && password === 'admin123') {
          return {
            id: 'ad1',
            name: 'HR Admin',
            email: 'admin@zpmc.lk',
            role: 'Admin' as UserRole,
          };
        } else if (email === 'viewer@zpmc.lk' && password === 'viewer123') {
          return {
            id: 'vi1',
            name: 'ZPMC Viewer',
            email: 'viewer@zpmc.lk',
            role: 'Viewer' as UserRole,
          };
        }

        return null;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id;
        session.user.role = token.role;
      }
      return session;
    },
  },
  pages: {
    signIn: '/login',
  },
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  secret: process.env.NEXTAUTH_SECRET || 'zpmc_lanka_org_chart_management_system_secret_key_2026',
};
